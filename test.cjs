const assert=require('node:assert/strict')
const fs=require('node:fs')
const localStorage={getItem(){return null},setItem(){}}
eval(fs.readFileSync('dist/model.js','utf8')+`
db.me='u2'
submitRequest('i6',day(),'')
const first=db.requests[0]
assert.throws(()=>submitRequest('i6',day(),''))
db.me='u1'
submitRequest('i6',day(1),'')
const second=db.requests[0]
assert.throws(()=>decide(first.id,'Approved'))
db.me='u3'
assert.throws(()=>submitRequest('i6',day(),''))
decide(first.id,'Approved')
assert.equal(second.state,'Declined')
assert.throws(()=>decide(second.id,'Approved'))
assert(!late(first))
assert.throws(()=>removeItem('i6'))
db.me='u2'
assert.throws(()=>giveBack(first.id))
db.me='u3'
giveBack(first.id)
assert(!loan('i6'))
assert.throws(()=>giveBack(first.id))
db.me='u1'
submitRequest('i6',day(-1),'')
const overdue=db.requests[0]
db.me='u3'
decide(overdue.id,'Approved')
assert(late(overdue))
giveBack(overdue.id)
assert(!late(overdue))
console.log('All lifecycle assertions passed.')
`)
