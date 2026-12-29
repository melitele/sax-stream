import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import xmlnode from '../lib/xmlnode.js';
import Memory from './memory.js';

describe('xmlnode', () => {
  it('should parse a single empty node', (_, done) => {
    const result = [];

    fs.createReadStream(`${import.meta.dirname}/one.xml`)
      .pipe(
        xmlnode({
          tag: 'ITEM'
        })
      )
      .pipe(new Memory(result))
      .on('finish', err => {
        assert.equal(result.length, 1);
        assert.deepEqual(result[0], {});
        done(err);
      });
  });

  it('should parse nodes with text', (_, done) => {
    const result = [];

    fs.createReadStream(`${import.meta.dirname}/two.xml`)
      .pipe(
        xmlnode({
          tag: 'ITEM'
        })
      )
      .pipe(new Memory(result))
      .on('finish', err => {
        assert.equal(result.length, 2);
        assert.ok('children' in result[0]);
        assert.equal(result[0].children.A.value, 'abc');
        assert.equal(result[0].children.B.value, '15');
        assert.equal(result[1].children.A.value, 'def');
        assert.equal(result[1].children.B.value, '16');
        done(err);
      });
  });

  it('should parse nodes with text in strict mode', (_, done) => {
    const result = [];

    fs.createReadStream(`${import.meta.dirname}/two.xml`)
      .pipe(
        xmlnode({
          strict: true,
          tag: 'item'
        })
      )
      .pipe(new Memory(result))
      .on('finish', err => {
        assert.equal(result.length, 2);
        assert.ok('children' in result[0]);
        assert.equal(result[0].children.a.value, 'abc');
        assert.equal(result[0].children.b.value, '15');
        assert.equal(result[1].children.a.value, 'def');
        assert.equal(result[1].children.b.value, '16');
        done(err);
      });
  });

  it('should parse nodes and attributes in lowercase mode', (_, done) => {
    const result = [];

    fs.createReadStream(`${import.meta.dirname}/three.xml`)
      .pipe(
        xmlnode({
          lowercase: true,
          tag: 'item'
        })
      )
      .pipe(new Memory(result))
      .on('finish', err => {
        assert.equal(result.length, 1);

        const item = result[0];

        const a = item.children.a;
        const b = item.children.b;

        assert.equal(a.length, 3);
        assert.equal(typeof b, 'object');

        assert.equal(a[0].attribs.attr, '1');

        done(err);
      });
  });

  it('should parse nodes with attributes when configured', (_, done) => {
    const result = [];

    fs.createReadStream(`${import.meta.dirname}/three.xml`)
      .pipe(
        xmlnode({
          tag: 'ITEM'
        })
      )
      .pipe(new Memory(result))
      .on('finish', err => {
        assert.equal(result.length, 1);
        const item = result[0];

        assert.ok('children' in item);
        assert.ok(!('attribs' in item));

        const a = item.children.A;
        const b = item.children.B;

        assert.equal(a.length, 3);
        assert.equal(typeof b, 'object');

        assert.equal(a[0].value, 'abc');
        assert.ok('attribs' in a[0]);
        assert.equal(a[0].attribs.ATTR, '1');

        assert.equal(a[1].value, 'def');
        assert.ok('attribs' in a[1]);
        assert.equal(a[1].attribs.ATTR, '2');

        assert.equal(a[2].value, 'ghi');
        assert.ok('attribs' in a[2]);
        assert.equal(a[2].attribs.ATTR, '3');

        assert.equal(b.value, '15');
        assert.ok('attribs' in b);
        assert.equal(b.attribs.ATTR, '4');

        done(err);
      });
  });

  it('should parse nodes with cdata', (_, done) => {
    const result = [];

    fs.createReadStream(`${import.meta.dirname}/four.xml`)
      .pipe(
        xmlnode({
          tag: 'ITEM'
        })
      )
      .pipe(new Memory(result))
      .on('finish', err => {
        assert.equal(result.length, 2);
        assert.ok('children' in result[0]);
        assert.equal(result[0].children.A.value, 'abc');
        assert.equal(result[0].children.B.value, '15');
        assert.equal(result[1].children.A.value, 'def');
        assert.equal(result[1].children.B.value, '16');
        done(err);
      });
  });

  it('should parse nodes with multiple non-nested tags', (_, done) => {
    const result = [];

    fs.createReadStream(`${import.meta.dirname}/five.xml`)
      .pipe(
        xmlnode({
          tag: ['ITEM', 'HEADER']
        })
      )
      .pipe(new Memory(result))
      .on('finish', err => {
        assert.equal(result.length, 2);
        assert.ok('record' in result[0]);
        assert.equal(result[0].tag, 'HEADER');
        assert.ok('children' in result[0].record);
        assert.equal(result[0].record.children.V.value, '1');

        assert.ok('record' in result[1]);
        assert.equal(result[1].tag, 'ITEM');
        assert.ok('children' in result[1].record);
        assert.equal(result[1].record.children.A.value, 'abc');
        assert.equal(result[1].record.children.B.value, '15');

        done(err);
      });
  });

  it('should parse nodes with multiple tags, ignoring a node while another tag is active', (_, done) => {
    const result = [];

    fs.createReadStream(`${import.meta.dirname}/six.xml`)
      .pipe(
        xmlnode({
          tag: ['ITEM', 'SAMPLE']
        })
      )
      .pipe(new Memory(result))
      .on('finish', err => {
        assert.equal(result.length, 3);
        assert.ok('record' in result[0]);
        assert.equal(result[0].tag, 'ITEM');
        assert.ok('children' in result[0].record);
        assert.equal(result[0].record.children.A.value, 'abc');
        assert.equal(result[0].record.children.B.value, '15');

        assert.ok('record' in result[1]);
        assert.equal(result[1].tag, 'ITEM');
        assert.ok('children' in result[1].record);
        assert.equal(result[1].record.children.A.value, 'abc');
        assert.equal(result[1].record.children.B.value, '15');

        assert.ok('record' in result[2]);
        assert.equal(result[2].tag, 'SAMPLE');
        assert.ok('children' in result[2].record);
        assert.equal(result[2].record.children.C.value, '12');

        done(err);
      });
  });

  it('should parse script elements', (_, done) => {
    const result = [];

    fs.createReadStream(`${import.meta.dirname}/page.html`)
      .pipe(
        xmlnode({
          tag: 'SCRIPT',
          trim: true,
          strict: false,
          noscript: true
        })
      )
      .pipe(new Memory(result))
      .on('finish', err => {
        assert.equal(result.length, 2);
        assert.equal(result[0].value, 'var z = 5;');
        assert.equal(result[1].value, 'z += 3;');
        done(err);
      });
  });
});
