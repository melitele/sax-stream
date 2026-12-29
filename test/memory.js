var Writable = require('node:stream').Writable;
var util = require('node:util');

module.exports = Memory;

function Memory(array) {
  if (!(this instanceof Memory)) {
    return new Memory(array);
  }

  Writable.call(this, { objectMode: true });
  this.array = array;
}

util.inherits(Memory, Writable);

Memory.prototype._write = function (item, _encoding, callback) {
  this.array.push(item);
  callback();
};
