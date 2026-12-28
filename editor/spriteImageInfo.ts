export interface ImageInfo {
  mime: 'image/png' | 'image/webp';
  width: number;
  height: number;
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readUInt24LE(buf: Buffer, offset: number): number {
  return buf[offset] | (buf[offset + 1] << 8) | (buf[offset + 2] << 16);
}

function parsePngInfo(buf: Buffer): ImageInfo | null {
  if (buf.length < 45 || !buf.subarray(0, 8).equals(PNG_SIG)) return null;

  let offset = 8;
  let width = 0;
  let height = 0;
  let hasIdat = false;
  let hasIend = false;

  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const nextOffset = dataStart + length + 4;
    if (nextOffset > buf.length) return null;

    if (offset === 8) {
      if (type !== 'IHDR' || length !== 13) return null;
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      if (width === 0 || height === 0) return null;
    } else if (type === 'IDAT') {
      hasIdat = true;
    } else if (type === 'IEND') {
      if (length !== 0) return null;
      hasIend = true;
      offset = nextOffset;
      break;
    }

    offset = nextOffset;
  }

  if (!hasIdat || !hasIend || width === 0 || height === 0 || offset !== buf.length) return null;
  return { mime: 'image/png', width, height };
}

function parseWebpInfo(buf: Buffer): ImageInfo | null {
  if (buf.length < 20) return null;
  if (buf.subarray(0, 4).toString('ascii') !== 'RIFF') return null;
  if (buf.subarray(8, 12).toString('ascii') !== 'WEBP') return null;

  const riffSize = buf.readUInt32LE(4);
  if (riffSize < 12) return null;
  const end = riffSize + 8;
  if (buf.length < end) return null;

  let offset = 12;
  let width = 0;
  let height = 0;
  let hasBitstream = false;

  while (offset + 8 <= end) {
    const fourcc = buf.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buf.readUInt32LE(offset + 4);
    const payloadStart = offset + 8;
    const payloadEnd = payloadStart + chunkSize;
    if (payloadEnd > end) return null;

    if (fourcc === 'VP8X') {
      if (chunkSize < 10) return null;
      width = 1 + readUInt24LE(buf, payloadStart + 4);
      height = 1 + readUInt24LE(buf, payloadStart + 7);
    } else if (fourcc === 'VP8L') {
      if (chunkSize < 5 || buf[payloadStart] !== 0x2f) return null;
      const bits = buf.readUInt32LE(payloadStart + 1);
      if (width === 0 || height === 0) {
        width = 1 + (bits & 0x3fff);
        height = 1 + ((bits >> 14) & 0x3fff);
      }
      hasBitstream = true;
    } else if (fourcc === 'VP8 ') {
      if (chunkSize < 10) return null;
      if (buf[payloadStart + 3] !== 0x9d || buf[payloadStart + 4] !== 0x01 || buf[payloadStart + 5] !== 0x2a) {
        return null;
      }
      if (width === 0 || height === 0) {
        width = buf.readUInt16LE(payloadStart + 6) & 0x3fff;
        height = buf.readUInt16LE(payloadStart + 8) & 0x3fff;
      }
      hasBitstream = true;
    } else if (fourcc === 'ANMF') {
      hasBitstream = true;
    }

    offset = payloadEnd + (chunkSize & 1);
  }

  if (!hasBitstream || width === 0 || height === 0 || offset < end) return null;
  return { mime: 'image/webp', width, height };
}

export function inspectImageBuffer(buf: Buffer): ImageInfo | null {
  if (buf.length < 12) return null;
  if (buf.subarray(0, 8).equals(PNG_SIG)) return parsePngInfo(buf);
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return parseWebpInfo(buf);
  }
  return null;
}

export function parseDataUrlImage(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const payload = match[2].replace(/\s+/g, '');
  if (!payload) return null;
  const buffer = Buffer.from(payload, 'base64');
  if (!buffer.length) return null;
  return { mime, buffer };
}
