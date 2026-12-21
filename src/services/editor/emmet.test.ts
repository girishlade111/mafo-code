import { describe, expect, it } from 'vitest';
import { abbreviationAtCursor, expandAbbreviation } from './emmet';

describe('expandAbbreviation', () => {
  it('expands a bare tag', () => {
    expect(expandAbbreviation('div')).toBe('<div></div>');
  });

  it('expands class and id shorthands', () => {
    expect(expandAbbreviation('div.card')).toBe('<div class="card"></div>');
    expect(expandAbbreviation('div#app.card.wide')).toBe(
      '<div id="app" class="card wide"></div>',
    );
    expect(expandAbbreviation('.card')).toBe('<div class="card"></div>');
    expect(expandAbbreviation('#app')).toBe('<div id="app"></div>');
  });

  it('expands child and sibling chains', () => {
    expect(expandAbbreviation('ul>li')).toBe('<ul><li></li></ul>');
    expect(expandAbbreviation('h1+p')).toBe('<h1></h1><p></p>');
    expect(expandAbbreviation('ul>li*3')).toBe(
      '<ul><li></li><li></li><li></li></ul>',
    );
  });

  it('expands attributes and text content', () => {
    expect(expandAbbreviation('a[href="/home"]')).toBe('<a href="/home"></a>');
    expect(expandAbbreviation('p{Hello}')).toBe('<p>Hello</p>');
  });

  it('treats void elements as self-contained', () => {
    expect(expandAbbreviation('img')).toBe('<img>');
    expect(expandAbbreviation('input:text')).toBe('<input type="text">');
    expect(expandAbbreviation('br')).toBe('<br>');
  });

  it('rejects input that is not an abbreviation', () => {
    expect(expandAbbreviation('')).toBeNull();
    expect(expandAbbreviation('hello world')).toBeNull();
    expect(expandAbbreviation('<div>')).toBeNull();
    expect(expandAbbreviation('div>')).toBeNull();
    expect(expandAbbreviation('div*0')).toBeNull();
  });
});

describe('abbreviationAtCursor', () => {
  it('finds the abbreviation immediately before the cursor', () => {
    expect(abbreviationAtCursor('    div.card')).toEqual({ start: 4, text: 'div.card' });
    expect(abbreviationAtCursor('ul>li*3')).toEqual({ start: 0, text: 'ul>li*3' });
  });

  it('returns null when there is nothing to expand', () => {
    expect(abbreviationAtCursor('')).toBeNull();
    expect(abbreviationAtCursor('    ')).toBeNull();
  });
});
