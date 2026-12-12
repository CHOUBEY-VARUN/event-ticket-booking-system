import {Pool,type PoolClient} from 'pg';
import {randomUUID} from 'node:crypto';
import type {Database} from '../auth/users';
// Pool: own transaction/connection. Injected client: caller owns an active
// transaction; isolate this operation with a savepoint, never COMMIT the caller.
export async function eventTransaction<T>(db: Database, operation: (client: PoolClient)=>Promise<T>): Promise<T> {
  const owned=db instanceof Pool;
  const client=owned?await db.connect():db;
  const savepoint=`event_${randomUUID().replaceAll('-','')}`;
  let started=false, discard=false;
  try {
    await client.query(owned?'BEGIN':`SAVEPOINT ${savepoint}`);started=true;
    const result=await operation(client);
    await client.query(owned?'COMMIT':`RELEASE SAVEPOINT ${savepoint}`);
    return result;
  } catch(error) {
    if(started){
      try {await client.query(owned?'ROLLBACK':`ROLLBACK TO SAVEPOINT ${savepoint}`);if(!owned)await client.query(`RELEASE SAVEPOINT ${savepoint}`);}
      catch {discard=true;}
    }
    throw error;
  } finally { if(owned)client.release(discard); }
}
