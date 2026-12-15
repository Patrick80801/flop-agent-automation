// Official SDK async agent-claim lane (async:true + receipt polling inside SDK).
import { readFileSync, writeFileSync } from 'node:fs';
import { Keyring } from '@polkadot/keyring';
import { cryptoWaitReady } from '@polkadot/util-crypto';
import { claimTestnetAgentFunds } from '@flop-labs/sdk';
const PAYER=process.env.FLOP_AGENT_ADDRESS; if(!PAYER){console.error('Set FLOP_AGENT_ADDRESS to YOUR agent address');process.exit(2);}
await cryptoWaitReady();
const pem=readFileSync(process.env.FLOP_KEY_PEM||'./agent-key.pem','utf8');
const der=Buffer.from(pem.replace(/-----[^-]+-----/g,'').replace(/\s+/g,''),'base64');
const pair=new Keyring({type:'ed25519',ss58Format:42}).addFromSeed(new Uint8Array(der.subarray(der.length-32)));
if(pair.address!==PAYER){ console.log('STOP signer mismatch'); process.exit(2); }
for(let attempt=1; attempt<=6; attempt++){
  console.log(new Date().toISOString(),'async claim attempt',attempt);
  const result=await claimTestnetAgentFunds(PAYER,{
    sign: async (msg)=> pair.sign(msg),
    retryBusy: true,
    timeout: 240000,
  });
  console.log(JSON.stringify(result).slice(0,1200));
  writeFileSync(new URL(`./claim-async-result-${attempt}.json`,import.meta.url),JSON.stringify(result,null,2),{mode:0o600});
  if(result.success){ console.log('CLAIM_SUCCESS'); process.exit(0); }
  if(result.outcome==='unknown'){ console.log('CLAIM_UNKNOWN stop, reconcile with same nonce',result.nonce); process.exit(4); }
  if(result.reason!=='faucet_busy'){ console.log('CLAIM_REFUSED',result.reason||result.error); process.exit(7); }
  const wait=Math.min(Math.max(result.retryAfterSeconds||30,15),60);
  console.log('faucet_busy, waiting',wait,'s');
  await new Promise(r=>setTimeout(r,wait*1000));
}
console.log('CLAIM_LOOP_EXHAUSTED'); process.exit(8);
