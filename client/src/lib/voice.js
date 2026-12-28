import { apiFetch } from './config';

// WebRTC P2P voice chat with dynamic server-provided STUN + TURN servers
export class VoiceChatManager {
  constructor(socket, onSpeakingChange, onError, onStatus) {
    this.socket = socket;
    this.onSpeakingChange = onSpeakingChange;
    this.onError = onError;
    this.onStatus = onStatus; // 'idle'|'waiting'|'connecting'|'connected'|'failed'
    this.localStream = null;
    this.peers = new Map();
    this.audioEls = new Map();
    this.audioCtx = null;
    this.analyserInterval = null;
    this.isMuted = false;
    this.active = false;
    this.iceServers = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ];
  }

  async loadIceServers() {
    try {
      const { ok, data } = await apiFetch('/api/ice-servers');
      if (ok && Array.isArray(data.iceServers) && data.iceServers.length) {
        this.iceServers = data.iceServers;
        return Boolean(data.hasTurn);
      }
    } catch {}
    return false;
  }

  _emitStatus() {
    if (!this.active) { this.onStatus?.('idle'); return; }
    const states = Array.from(this.peers.values()).map(pc => pc.connectionState);
    if (!states.length) this.onStatus?.('waiting');
    else if (states.some(s => s === 'connected')) this.onStatus?.('connected');
    else if (states.every(s => s === 'failed' || s === 'disconnected' || s === 'closed')) this.onStatus?.('failed');
    else this.onStatus?.('connecting');
  }

  async start() {
    try {
      await this.loadIceServers();
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      this.active = true;
      this.isMuted = false;
      this._emitStatus();
      this._setupDetector();
      return true;
    } catch {
      this.onError?.('تعذر تشغيل المايك — تأكد من صلاحية الميكروفون.');
      return false;
    }
  }

  stop() {
    this.active = false;
    this.onStatus?.('idle');
    if (this.analyserInterval) { clearInterval(this.analyserInterval); this.analyserInterval = null; }
    if (this.audioCtx) { this.audioCtx.close().catch(() => {}); this.audioCtx = null; }
    if (this.localStream) { this.localStream.getTracks().forEach(t => t.stop()); this.localStream = null; }
    for (const pc of this.peers.values()) try { pc.close(); } catch {}
    this.peers.clear();
    for (const el of this.audioEls.values()) { try { el.pause(); el.remove(); } catch {} }
    this.audioEls.clear();
    this.socket?.emit('webrtc_voice_state', { isMuted: true, isSpeaking: false });
  }

  setMute(mute) {
    this.isMuted = mute;
    if (this.localStream) this.localStream.getAudioTracks().forEach(t => { t.enabled = !mute; });
    this.socket?.emit('webrtc_voice_state', { isMuted: mute, isSpeaking: false });
  }

  _setupDetector() {
    if (!this.localStream) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const src = this.audioCtx.createMediaStreamSource(this.localStream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let prev = false;
      this.analyserInterval = setInterval(() => {
        if (!this.active || this.isMuted) {
          if (prev) { prev = false; this.onSpeakingChange?.(false); this.socket?.emit('webrtc_voice_state', { isMuted: true, isSpeaking: false }); }
          return;
        }
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        const speaking = avg > 18;
        if (speaking !== prev) {
          prev = speaking;
          this.onSpeakingChange?.(speaking);
          this.socket?.emit('webrtc_voice_state', { isMuted: false, isSpeaking: speaking });
        }
      }, 220);
    } catch {}
  }

  _createPeer(targetId) {
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    if (this.localStream) this.localStream.getTracks().forEach(t => pc.addTrack(t, this.localStream));
    pc.onicecandidate = (e) => {
      if (e.candidate) this.socket?.emit('webrtc_signal', { targetId, signalData: { candidate: e.candidate } });
    };
    pc.onconnectionstatechange = () => this._emitStatus();
    pc.oniceconnectionstatechange = () => this._emitStatus();
    pc.ontrack = (e) => {
      let el = this.audioEls.get(targetId);
      if (!el) {
        el = document.createElement('audio');
        el.autoplay = true;
        el.playsInline = true;
        document.body.appendChild(el);
        this.audioEls.set(targetId, el);
      }
      el.srcObject = e.streams[0];
    };
    this.peers.set(targetId, pc);
    return pc;
  }

  async syncPeers(players, myId) {
    if (!this.active || !myId) return;
    const remoteIds = new Set(players.filter(p => !p.isBot && p.id !== myId).map(p => p.id));
    for (const [id, pc] of this.peers.entries()) {
      if (!remoteIds.has(id)) {
        try { pc.close(); } catch {}
        this.peers.delete(id);
        this.audioEls.get(id)?.remove?.();
        this.audioEls.delete(id);
      }
    }
    this._emitStatus();
    for (const targetId of remoteIds) {
      if (!this.peers.has(targetId) && myId < targetId) {
        const pc = this._createPeer(targetId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this.socket?.emit('webrtc_signal', { targetId, signalData: { sdp: pc.localDescription } });
      }
    }
  }

  async handleSignal(senderId, signalData) {
    if (!this.active || !senderId || !signalData) return;
    try {
      let pc = this.peers.get(senderId);
      if (!pc) pc = this._createPeer(senderId);
      if (signalData.sdp) {
        // Glare: both sides offered at once. The peer with the larger id rolls back.
        if (signalData.sdp.type === 'offer' && pc.signalingState === 'have-local-offer') {
          const myId = this.socket?.id || '';
          if (myId > senderId) {
            await pc.setLocalDescription({ type: 'rollback' });
          } else {
            return; // our offer wins; the other side will answer it
          }
        }
        if (signalData.sdp.type === 'answer' && pc.signalingState !== 'have-local-offer') return;
        await pc.setRemoteDescription(new RTCSessionDescription(signalData.sdp));
        if (signalData.sdp.type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          this.socket?.emit('webrtc_signal', { targetId: senderId, signalData: { sdp: pc.localDescription } });
        }
      } else if (signalData.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signalData.candidate));
      }
    } catch {}
  }
}
