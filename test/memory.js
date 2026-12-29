import { Writable } from 'node:stream';

export default class Memory extends Writable {
  constructor(array) {
    super({ objectMode: true });
    this.array = array;
  }

  _write(item, _encoding, callback) {
    this.array.push(item);
    callback();
  }
}
