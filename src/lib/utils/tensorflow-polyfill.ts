/**
 * Polyfill for util.isNullOrUndefined removed in Node.js v14+
 * TensorFlow.js still references this deprecated function
 */

import util from 'node:util';

if (!util.isNullOrUndefined) {
  (
    util as typeof util & { isNullOrUndefined?: (val: unknown) => val is null | undefined }
  ).isNullOrUndefined = function (val: unknown): val is null | undefined {
    return val === null || val === undefined;
  };
}
