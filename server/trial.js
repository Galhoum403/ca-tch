const crypto = require('crypto');
// Temporary owner-trial link: only the SHA-256 hash of the token lives in
// code (repo is public). Link expires 2027-01-06 15:49 Africa/Cairo.
const TRIAL_TOKEN_HASH = 'cc748ff63e9b7d937936ce205f2ed8c43b07f84b1e759ca33038ef555426e2fb';
const TRIAL_EXPIRES_AT = Date.parse('2027-01-06T13:49:00Z');
const COOKIE = 'catch_trial';
function hash(v){return crypto.createHash('sha256').update(String(v||'')).digest('hex');}
function isValidToken(v){
  if(!v) return false;
  const a=Buffer.from(hash(v)); const b=Buffer.from(TRIAL_TOKEN_HASH);
  return a.length===b.length && crypto.timingSafeEqual(a,b);
}
function isExpired(now=Date.now()){return now>=TRIAL_EXPIRES_AT;}
function cookieToken(header){
  if(!header) return '';
  for(const part of String(header).split(';')){
    const [k,...rest]=part.trim().split('=');
    if(k===COOKIE) return decodeURIComponent(rest.join('=')||'');
  }
  return '';
}
// Returns 'none' | 'active' | 'expired'
function trialState(cookieHeader, now=Date.now()){
  const t=cookieToken(cookieHeader);
  if(!t || !isValidToken(t)) return 'none';
  return isExpired(now)?'expired':'active';
}
module.exports={TRIAL_EXPIRES_AT,COOKIE,isValidToken,isExpired,trialState};
