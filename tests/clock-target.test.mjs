import test from'node:test';import assert from'node:assert/strict';import{createRequire}from'node:module';const require=createRequire(import.meta.url),C=require('../dist/clock-target.js');
test('specific time selects today and preserves seconds',()=>{const now=new Date(2026,9,27,12,30,40,500).getTime();assert.equal(C.next('16:45:23',now),new Date(2026,9,27,16,45,23).getTime());assert.match(C.label('16:45:23',now),/^Today/);});
test('past time selects tomorrow, including across month and year boundaries',()=>{const now=new Date(2026,11,31,23,59,30).getTime();assert.equal(C.next('00:02:05',now),new Date(2027,0,1,0,2,5).getTime());assert.match(C.label('00:02:05',now),/^Tomorrow/);});
test('an exact current second is treated as passed',()=>{const now=new Date(2026,9,27,12,30,40).getTime();assert.equal(C.next('12:30:40',now),new Date(2026,9,28,12,30,40).getTime());});
test('minute precision defaults seconds to zero',()=>{const now=new Date(2026,9,27,12).getTime();assert.equal(C.next('12:05',now),new Date(2026,9,27,12,5).getTime());});
test('invalid or empty clock selections are rejected',()=>{for(const time of ['',null,'24:00','12:60','09:30:60','7:15','noon'])assert.throws(()=>C.next(time));});

test('Choosing 8 AM at 9 AM rolls to 8 AM the next day',()=>{
 const now=new Date(2026,11,4,9,0,0).getTime();
 assert.equal(C.next('08:00',now),new Date(2026,11,5,8,0,0).getTime());
});
