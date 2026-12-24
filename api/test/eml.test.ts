import { describe, expect, it } from 'vitest';
import { looksLikeEml, parseEml } from '@plan-d/shared';

const encode = (text: string) => new TextEncoder().encode(text);
const base64 = (text: string) => btoa(String.fromCharCode(...encode(text)));

describe('parseEml', () => {
  it('reads the subject and plain-text body', () => {
    const parsed = parseEml(encode(['Subject: Trip booked', 'Content-Type: text/plain', '', 'Ref ABC123'].join('\r\n')));
    expect(parsed.subject).toBe('Trip booked');
    expect(parsed.text).toBe('Trip booked\n\nRef ABC123');
  });

  it('decodes RFC 2047 encoded subjects', () => {
    const parsed = parseEml(encode(`Subject: =?UTF-8?B?${base64('Réservation')}?=\n\nhi`));
    expect(parsed.subject).toBe('Réservation');
  });

  it('prefers the plain-text part of a multipart message and decodes quoted-printable', () => {
    const message = [
      'Subject: Hotel booking',
      'MIME-Version: 1.0',
      'Content-Type: multipart/alternative; boundary="XYZ"',
      '',
      '--XYZ',
      'Content-Type: text/html; charset=utf-8',
      '',
      '<p>HTML <b>only</b></p>',
      '--XYZ',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: quoted-printable',
      '',
      'Caf=C3=A9 check-in=',
      ' 15:00',
      '--XYZ--',
    ].join('\n');
    expect(parseEml(encode(message)).text).toBe('Hotel booking\n\nCafé check-in 15:00');
  });

  it('converts an HTML-only body to text', () => {
    const message = ['Subject: Stay', 'Content-Type: text/html', '', '<div>Hotel <b>Sakura</b>&amp; spa</div>'].join('\n');
    expect(parseEml(encode(message)).text).toBe('Stay\n\nHotel Sakura& spa');
  });

  it('decodes base64 bodies', () => {
    const message = ['Subject: Check-in', 'Content-Transfer-Encoding: base64', '', base64('Check-in 15:00')].join('\n');
    expect(parseEml(encode(message)).text).toBe('Check-in\n\nCheck-in 15:00');
  });

  it('never throws on malformed input', () => {
    expect(() => parseEml(encode('Content-Type: multipart/mixed\n\n--broken'))).not.toThrow();
  });
});

describe('looksLikeEml', () => {
  it('accepts messages with a known header and rejects other text', () => {
    expect(looksLikeEml(encode('From: a@example.com\nSubject: x\n\nbody'))).toBe(true);
    expect(looksLikeEml(encode('hello world'))).toBe(false);
    expect(looksLikeEml(encode('From: a\u0000b'))).toBe(false);
  });
});
