import { describe, expect, it } from 'vitest';
import { formatDexSignature, shortSignature } from './dex-signature';

describe('formatDexSignature', () => {
  it.each([
    [
      'Lcom/example/Parser;->parse(Ljava/lang/String;)V',
      'com.example.Parser.parse(java.lang.String)',
    ],
    ['La/b/C$Inner;->m(I[Lokio/Buffer;Z)J', 'a.b.C.Inner.m(int, okio.Buffer[], boolean)'],
    ['La/b/C;->m([[BSCJFDV)V', 'a.b.C.m(byte[][], short, char, long, float, double, void)'],
    ['La/b/C;->m(X)V', 'a.b.C.m(X)'],
    ['La/b/C;->m(Lokio/Buffer', 'a.b.C.m(okio.Buffer)'],
    ['La/b/C;->m([', 'a.b.C.m([])'],
    ['La/b/C;-><init>()V', 'a.b.C.C()'],
    ['Lcom/example/Parser;->parse', 'com.example.Parser.parse'],
    ['Parser.parse', 'Parser.parse'],
    ['JNI:foo', 'JNI:foo'],
  ])('reads %s as %s', (signature, readable) => {
    expect(formatDexSignature(signature)).toBe(readable);
  });
});

describe('shortSignature', () => {
  it.each([
    [
      'Lorg/horaapps/leafpic/util/BackupHelper;->restore()',
      'org.horaapps.leafpic.util',
      'BackupHelper.restore()',
    ],
    ['Lcom/a/std/Outer$Vanilla;->read(Lcom/a/P;)V', 'com.a.std', 'Outer$Vanilla.read()'],
    ['Lcom/a/B;-><init>()V', 'com.a', 'B.B()'],
    ['LA;->a()V', null, 'A.a()'],
    ['com.example.Parser.parse(java.lang.String)', 'com.example', 'Parser.parse()'],
    ['Parser.parse', null, 'Parser.parse()'],
    ['$s8MyAppMain', null, '$s8MyAppMain'],
  ])('splits %s into its package and its Class.method()', (signature, packageName, display) => {
    expect(shortSignature(signature)).toEqual({ packageName, display });
  });
});
