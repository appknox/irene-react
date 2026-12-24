import { describe, expect, it } from 'vitest';

import {
  buildAppOwner,
  buildComponentOwner,
  buildEdgesFinding,
  buildFrame,
  buildOwnedFinding,
  buildWitnessPath,
} from '@tests/factories';

import {
  callPathSteps,
  fixHereIndex,
  groupByOwner,
  shortSignature,
  witnessPathItems,
  type WitnessItem,
} from './witness-path';

import { formatDexSignature } from './dex-signature';

/** Path items that differ only in who owns them. */
const itemsOwnedBy = (...owners: (WitnessItem['owner'] | undefined)[]) =>
  witnessPathItems(
    buildOwnedFinding({
      witness_nodes: owners.map((owner) => ({ signature: buildFrame().signature, owner })),
    })
  );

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

describe('witnessPathItems', () => {
  it('lists the first caller and then every callee when only edges are sent', () => {
    const frames = [buildFrame(), buildFrame(), buildFrame()];
    const [first, second] = buildWitnessPath(frames);

    const items = witnessPathItems(
      buildEdgesFinding({
        witness_path: [
          { caller: first?.caller ?? '', callee: first?.callee ?? '', edge_type: 'XML_CALLBACK' },
          { caller: second?.caller ?? '', callee: second?.callee ?? '', edge_type: 'DIRECT' },
        ],
      })
    );

    expect(items).toEqual(
      frames.map((frame, index) => ({
        signature: frame.signature,
        display: frame.fullName,
        shortDisplay: frame.shortName,
        packageName: frame.packageName,
        edgeType: index === 1 ? 'XML_CALLBACK' : null,
        note: null,
        owner: null,
      }))
    );
  });

  it('prefers the annotated nodes over the edges', () => {
    const finding = buildOwnedFinding({
      witness_path: buildWitnessPath([buildFrame(), buildFrame()]),
    });

    const items = witnessPathItems(finding);

    expect(items.map(({ signature, note, owner }) => ({ signature, note, owner }))).toEqual(
      finding.witness_nodes
    );
  });

  it('leaves out a node or an edge end without a signature', () => {
    const frame = buildFrame();

    expect(
      witnessPathItems(buildOwnedFinding({ witness_nodes: [{ signature: '' }, frame] }))
    ).toHaveLength(1);

    expect(
      witnessPathItems(
        buildEdgesFinding({ witness_path: [{ caller: '', callee: frame.signature }] })
      )
    ).toHaveLength(1);
  });

  it('is empty without a path', () => {
    expect(witnessPathItems(buildEdgesFinding({ witness_path: [] }))).toEqual([]);
    expect(witnessPathItems(null)).toEqual([]);
  });
});

describe('groupByOwner', () => {
  it('puts neighbours with one owner in one group', () => {
    const app = buildAppOwner();
    const library = buildComponentOwner();

    expect(
      groupByOwner(itemsOwnedBy(app, app, library, app)).map(({ kind, label, items }) => [
        kind,
        label,
        items.length,
      ])
    ).toEqual([
      ['APP', app.label, 2],
      ['COMPONENT', library.label, 1],
      ['APP', app.label, 1],
    ]);
  });

  it('starts a new group when the kind stays and the label changes', () => {
    const [first, second] = [
      buildComponentOwner({ label: 'a' }),
      buildComponentOwner({ label: 'b' }),
    ];

    expect(groupByOwner(itemsOwnedBy(first, second))).toHaveLength(2);
  });

  it('puts frames nobody owns in one group without a name', () => {
    const groups = groupByOwner(itemsOwnedBy(null, undefined));

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ kind: null, label: null });
  });
});

describe('fixHereIndex', () => {
  const app = buildAppOwner();
  const library = buildComponentOwner();

  it.each([
    ['the last app frame before the library', [app, app, library, library], 1],
    ['the last hand-off when the path re-enters the app', [app, library, app, library], 2],
    ['the app frame before one nobody owns', [app, null], 0],
    ['nothing when ownership is unknown', [null, null], -1],
    ['nothing when the path never leaves the app', [app, app], -1],
  ])('answers %s', (_, owners, index) => {
    expect(fixHereIndex(itemsOwnedBy(...owners))).toBe(index);
  });
});

describe('callPathSteps', () => {
  const marks = (finding: Parameters<typeof callPathSteps>[0]) =>
    callPathSteps(finding).map(({ marker }) => marker);

  it('marks the entry point, the frame to fix and the vulnerable function', () => {
    const steps = callPathSteps(buildOwnedFinding());

    expect(steps.map(({ marker }) => marker)).toEqual([
      'milestone',
      'milestone',
      'hollow',
      'vulnerable',
    ]);

    expect(steps.findIndex(({ isEntry }) => isEntry)).toBe(0);
    expect(steps.findIndex(({ isFixHere }) => isFixHere)).toBe(1);
    expect(steps.findIndex(({ isTarget }) => isTarget)).toBe(3);
  });

  it('marks no frame to fix when nobody owns them', () => {
    expect(marks(buildEdgesFinding())).toEqual(['milestone', 'hollow', 'vulnerable']);
  });

  it('takes a path of one frame as its entry point only', () => {
    const [step] = callPathSteps(buildOwnedFinding({ witness_nodes: [buildFrame()] }));

    expect(step).toMatchObject({ isEntry: true, isTarget: false, marker: 'milestone' });
  });

  it('says in words how a frame is reached when that is not a direct call', () => {
    const [first, second, third] = [buildFrame(), buildFrame(), buildFrame()];

    const steps = callPathSteps(
      buildOwnedFinding({
        witness_nodes: [
          first,
          { ...second, edge_type: 'XML_ON_CLICK' },
          { ...third, edge_type: 'DIRECT' },
        ],
      })
    );

    expect(steps.map(({ edgeLabel }) => edgeLabel)).toEqual([null, 'xml on click', null]);
  });
});
