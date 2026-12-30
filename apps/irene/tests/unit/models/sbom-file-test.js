import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

import { setupMirage } from 'ember-cli-mirage/test-support';
import {
  ReachabilityRunState,
  ReachabilityScanStatus,
  SbomScanStatus,
} from 'irene/models/sbom-file';

module('Unit | Model | sbom file', function (hooks) {
  setupTest(hooks);
  setupMirage(hooks);

  hooks.beforeEach(function () {
    this.store = this.owner.lookup('service:store');

    this.pushFile = (attrs) => {
      const record = this.server.create('sbom-file', attrs);

      return this.store.push(
        this.store.normalize('sbom-file', record.toJSON())
      );
    };
  });

  test('reachabilityStatus is stored independently of scan status', function (assert) {
    const record = this.server.create('sbom-file', {
      status: 3,
      reachability_status: ReachabilityScanStatus.IN_PROGRESS,
    });

    const model = this.store.push(
      this.store.normalize('sbom-file', record.toJSON())
    );

    assert.strictEqual(model.status, record.status);
    assert.strictEqual(model.reachabilityStatus, record.reachability_status);
  });

  test.each(
    'isReachabilityRunning is true only while the reachability scan is queued or running',
    [
      [ReachabilityScanStatus.PENDING, true],
      [ReachabilityScanStatus.IN_PROGRESS, true],
      [ReachabilityScanStatus.COMPLETED, false],
      [ReachabilityScanStatus.FAILED, false],
      [ReachabilityScanStatus.SKIPPED, false],
      [ReachabilityScanStatus.TIMED_OUT, false],
      [null, false],
    ],
    function (assert, [status, expected]) {
      const model = this.pushFile({ reachability_status: status });

      assert.strictEqual(model.isReachabilityRunning, expected);
    }
  );

  test.each(
    'isReachabilityNotRun is true only when the reachability scan failed, was skipped or timed out',
    [
      [ReachabilityScanStatus.FAILED, true],
      [ReachabilityScanStatus.SKIPPED, true],
      [ReachabilityScanStatus.TIMED_OUT, true],
      [ReachabilityScanStatus.PENDING, false],
      [ReachabilityScanStatus.IN_PROGRESS, false],
      [ReachabilityScanStatus.COMPLETED, false],
      [null, false],
    ],
    function (assert, [status, expected]) {
      const model = this.pushFile({ reachability_status: status });

      assert.strictEqual(model.isReachabilityNotRun, expected);
    }
  );

  test.each(
    'hasNothingToTrace is true only for a completed scan the engine had nothing to run on',
    [
      [
        ReachabilityScanStatus.COMPLETED,
        ReachabilityRunState.NOT_APPLICABLE,
        true,
      ],
      [ReachabilityScanStatus.COMPLETED, null, false],
      [
        ReachabilityScanStatus.FAILED,
        ReachabilityRunState.NOT_APPLICABLE,
        false,
      ],
      [null, null, false],
    ],
    function (assert, [status, runState, expected]) {
      const model = this.pushFile({
        reachability_status: status,
        reachability_run_state: runState,
      });

      assert.strictEqual(model.hasNothingToTrace, expected);
    }
  );

  test.each(
    'isPartiallyCompleted is true only when the SBOM is done and its reachability run did not finish',
    [
      [SbomScanStatus.COMPLETED, ReachabilityScanStatus.FAILED, true],
      [SbomScanStatus.COMPLETED, ReachabilityScanStatus.TIMED_OUT, true],
      [SbomScanStatus.COMPLETED, ReachabilityScanStatus.SKIPPED, false],
      [SbomScanStatus.COMPLETED, ReachabilityScanStatus.COMPLETED, false],
      [SbomScanStatus.COMPLETED, null, false],
      [SbomScanStatus.FAILED, ReachabilityScanStatus.FAILED, false],
    ],
    function (assert, [status, reachabilityStatus, expected]) {
      const model = this.pushFile({
        status,
        reachability_status: reachabilityStatus,
      });

      assert.strictEqual(model.isPartiallyCompleted, expected);
    }
  );
});
