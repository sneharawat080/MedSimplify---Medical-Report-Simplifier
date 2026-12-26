import test from 'node:test';
import assert from 'node:assert/strict';
import {parseReport,summarize,SAMPLE} from '../web/parser.js';
test('synthetic report retains source, ranges, flags and unmatched headings',()=>{const {rows,unmatched}=parseReport(SAMPLE);assert.equal(rows.length,6);assert.deepEqual(summarize(rows),{within:4,above:1,below:0,'not-compared':1});assert.equal(rows[3].source,'Glucose | 108 | mg/dL | 70–99');assert.ok(unmatched.length>=3);});
test('missing and reversed ranges never use guessed defaults',()=>{const {rows}=parseReport('Glucose | 90 | mg/dL |\nGlucose | 90 | mg/dL | 100-70\nGlucose | 90 | mg/dL | 70-100 mmol/L');assert.equal(rows.length,3);assert.ok(rows.every(r=>r.status==='not-compared'));});
test('boundaries, negative numbers and duplicate names',()=>{const {rows}=parseReport('Test: 0 mmol/L (-1 to 0)\nTest | -2 | mmol/L | -1–0');assert.deepEqual(rows.map(r=>r.status),['within','below']);assert.equal(rows.length,2);});
test('qualitative or incomplete values remain unmatched',()=>{const r=parseReport('Some text\nResult | positive | qualitative |\nGlucose | 90 | | 70-99');assert.equal(r.rows.length,0);assert.equal(r.unmatched.length,3);});
test('unit mismatches are not compared',()=>{const {rows}=parseReport('Value | 5 | mg/dL | 1–6 mmol/L\nValue | 4 | mg/dL | 1–6 mg/dL');assert.deepEqual(rows.map(r=>r.status),['not-compared','within']);});
