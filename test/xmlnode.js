var fs = require('node:fs');
var { describe, it } = require('node:test');
var assert = require('node:assert/strict');

var xmlnode = require('..');
var memory = require('./memory.js');

describe('xmlnode', () => {
  it('should parse a single empty node', (_, done) => {
    var result = [];

    fs.createReadStream(`${__dirname}/one.xml`)
      .pipe(
        xmlnode({
          tag: 'ITEM'
        })
      )
      .pipe(memory(result))
      .on('finish', err => {
        assert.equal(result.length, 1);
        assert.deepEqual(result[0], {});
        done(err);
      });
  });

  it('should parse nodes with text', (_, done) => {
    var result = [];

    fs.createReadStream(`${__dirname}/two.xml`)
      .pipe(
        xmlnode({
          tag: 'ITEM'
        })
      )
      .pipe(memory(result))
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
    var result = [];

    fs.createReadStream(`${__dirname}/two.xml`)
      .pipe(
        xmlnode({
          strict: true,
          tag: 'item'
        })
      )
      .pipe(memory(result))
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
    var result = [];

    fs.createReadStream(`${__dirname}/three.xml`)
      .pipe(
        xmlnode({
          lowercase: true,
          tag: 'item'
        })
      )
      .pipe(memory(result))
      .on('finish', err => {
        var item;
        var a;
        var b;

        assert.equal(result.length, 1);

        item = result[0];

        a = item.children.a;
        b = item.children.b;

        assert.equal(a.length, 3);
        assert.equal(typeof b, 'object');

        assert.equal(a[0].attribs.attr, '1');

        done(err);
      });
  });

  it('should parse nodes with attributes when configured', (_, done) => {
    var result = [];

    fs.createReadStream(`${__dirname}/three.xml`)
      .pipe(
        xmlnode({
          tag: 'ITEM'
        })
      )
      .pipe(memory(result))
      .on('finish', err => {
        var item;
        var a;
        var b;

        assert.equal(result.length, 1);
        item = result[0];

        assert.ok('children' in item);
        assert.ok(!('attribs' in item));

        a = item.children.A;
        b = item.children.B;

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
    var result = [];

    fs.createReadStream(`${__dirname}/four.xml`)
      .pipe(
        xmlnode({
          tag: 'ITEM'
        })
      )
      .pipe(memory(result))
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
    var result = [];

    fs.createReadStream(`${__dirname}/five.xml`)
      .pipe(
        xmlnode({
          tag: ['ITEM', 'HEADER']
        })
      )
      .pipe(memory(result))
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
    var result = [];

    fs.createReadStream(`${__dirname}/six.xml`)
      .pipe(
        xmlnode({
          tag: ['ITEM', 'SAMPLE']
        })
      )
      .pipe(memory(result))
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
    var result = [];

    fs.createReadStream(`${__dirname}/page.html`)
      .pipe(
        xmlnode({
          tag: 'SCRIPT',
          trim: true,
          strict: false,
          noscript: true
        })
      )
      .pipe(memory(result))
      .on('finish', err => {
        assert.equal(result.length, 2);
        assert.equal(result[0].value, 'var z = 5;');
        assert.equal(result[1].value, 'z += 3;');
        done(err);
      });
  });
});
