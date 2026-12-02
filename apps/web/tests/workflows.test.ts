import test from "node:test";
import assert from "node:assert/strict";
import {PDFDocument} from "pdf-lib";
import {unzipSync} from "fflate";
import {settings} from "../lib/options";
import {runPipeline} from "../lib/workflows";
import {processPdf} from "../lib/pdf-engine";
test("batch and sequential operations preserve page sequence",async()=>{
 const doc=await PDFDocument.create();doc.addPage([150,280]);doc.addPage([240,360]);const bytes=await doc.save();
 const data=await runPipeline([bytes,bytes],["reverse","rotate"],settings.parse({}),true);
 const entries=Object.values(unzipSync(data.bytes));assert.equal(entries.length,2);
 for(const input of entries){const out=await PDFDocument.load(input);assert.deepEqual(out.getPages().map(p=>[p.getWidth(),p.getRotation().angle]),[[240,90],[150,90]])}
});
test("form edits persist as field values",async()=>{
 const doc=await PDFDocument.create(),page=doc.addPage([240,360]);const form=doc.getForm();
 form.createTextField("Name").addToPage(page);form.createCheckBox("Consent").addToPage(page);
 const result=await processPdf("fill",[await doc.save()],settings.parse({text:JSON.stringify({Name:"Test",Consent:true})}));
 const read=(await PDFDocument.load(result.bytes)).getForm();assert.equal(read.getTextField("Name").getText(),"Test");assert.ok(read.getCheckBox("Consent").isChecked());
});
for(const op of ["note","highlight","underline","draw","draw-signature"]){
 test(op,async()=>{const doc=await PDFDocument.create();doc.addPage([200,200]);const data=await processPdf(op,[await doc.save()],settings.parse({text:"Review",strokes:[[[0,0],[1,1]]]}));const out=await PDFDocument.load(data.bytes);assert.equal(out.getPageCount(),1);
 if(op==="note")assert.equal(out.getPage(0).node.Annots()?.size(),1);else assert.ok(out.getPage(0).node.Contents());});
}
