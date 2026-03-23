import { describe, it, expect } from 'vitest';
import { parse } from '@intelligent-doc-qa/api/modules/parser';

describe('Parser unit tests', () => {
  it('returns empty array for empty string', () => {
    const chunks = parse('', 'txt', 'doc-1');
    expect(chunks).toHaveLength(0);
  });

  it('returns single chunk for single character', () => {
    const chunks = parse('a', 'txt', 'doc-2');
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toBe('a');
    expect(chunks[0].index).toBe(0);
  });

  it('returns single chunk for exactly 1000 characters', () => {
    const content = 'x'.repeat(1000);
    const chunks = parse(content, 'txt', 'doc-3');
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toHaveLength(1000);
  });

  it('splits content longer than 1000 chars into multiple chunks', () => {
    const content = 'a'.repeat(1500);
    const chunks = parse(content, 'txt', 'doc-4');
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c) => expect(c.content.length).toBeLessThanOrEqual(1000));
  });

  it('adjacent chunks overlap by 100 characters', () => {
    const content = 'a'.repeat(1500);
    const chunks = parse(content, 'txt', 'doc-5');
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    const tail = chunks[0].content.slice(-100);
    const head = chunks[1].content.slice(0, 100);
    expect(tail).toBe(head);
  });

  it('handles Chinese characters', () => {
    const content = '你好世界'.repeat(300); // 1200 chars
    const chunks = parse(content, 'txt', 'doc-6');
    expect(chunks.length).toBeGreaterThan(0);
    chunks.forEach((c) => expect(c.content.length).toBeLessThanOrEqual(1000));
  });

  it('handles emoji characters', () => {
    const content = '😀'.repeat(300); // 300 emoji (each is 2 code units in JS)
    const chunks = parse(content, 'txt', 'doc-7');
    expect(chunks.length).toBeGreaterThan(0);
    chunks.forEach((c) => expect(c.content.length).toBeLessThanOrEqual(1000));
  });

  it('assigns sequential index values', () => {
    const content = 'b'.repeat(2500);
    const chunks = parse(content, 'txt', 'doc-8');
    chunks.forEach((c, i) => expect(c.index).toBe(i));
  });

  it('assigns unique chunkIds', () => {
    const content = 'c'.repeat(2500);
    const chunks = parse(content, 'txt', 'doc-9');
    const ids = new Set(chunks.map((c) => c.chunkId));
    expect(ids.size).toBe(chunks.length);
  });

  it('sets documentId on each chunk', () => {
    const chunks = parse('hello world', 'txt', 'my-doc');
    chunks.forEach((c) => expect(c.documentId).toBe('my-doc'));
  });

  it('initialises embedding as empty array', () => {
    const chunks = parse('hello', 'txt', 'doc-10');
    chunks.forEach((c) => expect(c.embedding).toEqual([]));
  });

  it('markdown: splits at paragraph boundaries', () => {
    const para1 = 'First paragraph content.';
    const para2 = 'Second paragraph content.';
    const content = `${para1}\n\n${para2}`;
    const chunks = parse(content, 'markdown', 'doc-md');
    // Both paragraphs fit in one chunk
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toContain(para1);
    expect(chunks[0].content).toContain(para2);
  });

  it('markdown: long paragraphs fall back to sliding window', () => {
    const longPara = 'w'.repeat(1500);
    const chunks = parse(longPara, 'markdown', 'doc-md2');
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c) => expect(c.content.length).toBeLessThanOrEqual(1000));
  });
});
