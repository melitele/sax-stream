var Transform = require('node:stream').Transform;
var util = require('node:util');
var sax = require('sax');
var elem = require('./elem.js');
var debug = require('debug')('sax-stream');

module.exports = XmlNode;

function XmlNode(options) {
  if (!(this instanceof XmlNode)) {
    return new XmlNode(options);
  }

  Transform.call(this, {
    highWaterMark: options.highWaterMark || 350,
    objectMode: true
  });
  this.records = [];
  this.error = null;
  this.parser = this.createSaxParser(options);
}

util.inherits(XmlNode, Transform);

XmlNode.prototype.createSaxParser = function (options) {
  function matchSingle(name) {
    return name === options.tag;
  }

  function matchAny(name) {
    return options.tag.indexOf(name) !== -1;
  }

  function pushBare(_tag, record) {
    self.records.push(record);
  }

  function pushWithTag(tag, record) {
    self.records.push({
      tag: tag,
      record: record
    });
  }

  var self = this;
  var record;
  var parser = sax.parser(options.strict || false, prepareParserOptions(options));

  var matchesTag = matchSingle;
  var push = pushBare;
  if (Array.isArray(options.tag)) {
    matchesTag = matchAny;
    push = pushWithTag;
  }

  parser.onopentag = node => {
    debug('Open "%s"', node.name);
    if (record) {
      record = elem.addChild(record, node.name);
    } else if (matchesTag(node.name)) {
      record = {};
    }
    if (record && Object.keys(node.attributes).length) {
      record.attribs = node.attributes;
    }
  };

  parser.onclosetag = tag => {
    debug('Closed "%s"', tag);
    if (matchesTag(tag) && !record.parent) {
      debug('Emitting record', record);
      push(tag, record);
      record = undefined;
    } else if (record) {
      record = record.parent;
    }
  };

  parser.ontext = value => {
    if (record) {
      elem.addText(record, value);
    }
  };

  parser.oncdata = value => {
    if (record) {
      elem.concatText(record, value);
    }
  };

  parser.onerror = err => {
    self.error = err;
  };

  parser.onend = () => {
    debug('onend - flushing remaining items');
    self.pushAll(self.callback);
    self.callback = null;
  };

  return parser;
};

XmlNode.prototype.pushAll = function (callback) {
  if (this.error) {
    callback(this.error);
    this.error = null;
    return;
  }
  debug('pushing %d', this.records.length);
  this.records.forEach(this.push.bind(this));
  this.records.length = 0;
  callback();
};

XmlNode.prototype._transform = function (chunk, _encoding, callback) {
  this.parser.write(chunk.toString());
  this.pushAll(callback);
};

XmlNode.prototype._flush = function (callback) {
  this.callback = callback;
  this.parser.close();
};

function prepareParserOptions(options) {
  return ['trim', 'normalize', 'lowercase', 'xmlns', 'position', 'strictEntities', 'noscript'].reduce(
    (opts, name) => {
      if (name in options) {
        opts[name] = options[name];
      }
      return opts;
    },
    {
      position: false
    }
  );
}
