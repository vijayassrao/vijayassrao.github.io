const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const h=fs.readFileSync(require('path').join(__dirname,'../worker/dashboard.html'),'utf8');
function segment(start,end){return h.slice(h.indexOf(start),h.indexOf(end,h.indexOf(start)))}
const globals='const norm=x=>String(x??"").toLowerCase(), val=(x,d)=>x??d; const C=[{key:"roleCategory",type:"multi"},{key:"date",type:"date"},{key:"company",type:"multi"}]; const recs=[{date:"2099-01-01",company:"Synthetic A",role:"Tester A",req:"EXAMPLE-A",roleCategory:"Red Team / Offensive Security"},{date:"2099-01-02",company:"Synthetic B",role:"Tester B",req:"EXAMPLE-B",roleCategory:"Blue Team / Defensive Security"}]; const documentPath=x=>x;';
const code=globals+segment('const ROLE_CATEGORIES=','const controls={}')+'\n'+segment('function reportCells(','function reportTable(')+`
const [a,b]=recs;
const q=(selected,more={})=>({q:"",cols:{roleCategory:{selected:new Set(selected)},...more}});
assert(filterMatches(a,q(["Red Team / Offensive Security"])));
assert(!filterMatches(b,q(["Red Team / Offensive Security"])));
assert(filterMatches(b,q(["Red Team / Offensive Security","Blue Team / Defensive Security"])));
assert(!filterMatches(a,q(["Red Team / Offensive Security"],{date:{dates:new Set(["2099-01-02"])}})));
assert(filterMatches(a,q([],{company:{selected:new Set(["Synthetic A"])}})));
assert.equal(reportRowCategory(["Synthetic A","Tester A"],reportColumns(["Company","Role"]),"2099-01-01"),"Red Team / Offensive Security");
assert.equal(reportRowCategory(["Synthetic A","Tester A"],reportColumns(["Company","Role"]),"2099-01-02"),"Unknown");
assert.equal(reportRowCategory(["Synthetic A","Tester A","Security Research"],reportColumns(["Company","Role","Role category"]),"2099-01-01"),"Security Research");
assert.equal(exactRoleCategory("not a category"),"Unknown");
`;
vm.runInNewContext(code,{assert});
console.log('PASS: synthetic multi-column filters, multiple role categories, archived report category matching and unknown handling');
