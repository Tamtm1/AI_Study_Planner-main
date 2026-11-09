// Test-only transport: real Worker handlers and D1 SQL, with no listening socket.
import readline from 'node:readline';
import { handle } from '../cloudflare/d1-adapter/src/index.js';
import { database } from '../cloudflare/d1-adapter/test/helpers/d1.js';
const fixture=database();
fixture.env.ENVIRONMENT='test';
fixture.env.REGISTER_REQUEST_LIMIT=100;
fixture.env.LOGIN_REQUEST_LIMIT=100;
for await (const line of readline.createInterface({input:process.stdin,crlfDelay:Infinity})) {
  try {
    const {path,payload,method='POST'}=JSON.parse(line);
    const request=new Request('https://learning-test.invalid'+path,{method,
      headers:{'content-type':'application/json','x-gateway-secret':fixture.env.GATEWAY_SECRET},
      ...(method==='GET'?{}:{body:JSON.stringify(payload??{})})});
    const response=await handle(request,fixture.env);
    process.stdout.write(JSON.stringify({status:response.status,data:await response.json()})+'\n');
  } catch(error) {
    process.stdout.write(JSON.stringify({status:500,data:{error:error.name}})+'\n');
  }
}
fixture.close();
