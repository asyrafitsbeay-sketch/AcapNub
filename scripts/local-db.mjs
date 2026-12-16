import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const dir=fileURLToPath(new URL('../drizzle/',import.meta.url));

// Unit tests use memory. The full server passes the user's SQLite path.
export function localDb(filename=':memory:'){
  const db=new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  const migrations=readdirSync(dir).filter(x=>x.endsWith('.sql')).sort();
  db.exec('BEGIN IMMEDIATE');
  try{
    const {user_version:version}=db.prepare('PRAGMA user_version').get();
    if(version>migrations.length)throw new Error('Open this database with a newer version of the game.');
    for(let i=version;i<migrations.length;i++){
      db.exec(readFileSync(join(dir,migrations[i]),'utf8'));
      db.exec('PRAGMA user_version='+(i+1));
    }
    db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');db.close();throw e}
  return {
    close(){db.close()},
    prepare(sql){
      const s=db.prepare(sql);
      let args=[];
      return {
        bind(...values){args=values;return this},
        all(){return {results:s.all(...args)}},
        run(){return Promise.resolve({meta:s.run(...args)})}
      };
    },
    async batch(stmts){
      db.exec('BEGIN');
      try{const data=stmts.map(s=>s.all());db.exec('COMMIT');return data}
      catch(e){db.exec('ROLLBACK');throw e}
    }
  };
}
