import { module, test } from 'qunit';
import { click, render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { setupIntl, t } from 'ember-intl/test-support';
import { setupRenderingTest } from 'ember-qunit';
import Service from '@ember/service';

const PLACEHOLDER = '[data-test-placeholder]';
const FAILURE = '[data-test-reactComponent-failure]';
const FAILURE_TEXT = '[data-test-reactComponent-failureText]';
const RELOAD_BTN = '[data-test-reactComponent-reloadBtn]';

module('Integration | Component | react-component | failure', function (hooks) {
  setupRenderingTest(hooks);
  setupIntl(hooks, 'en');

  hooks.beforeEach(function () {
    const reloads = [];
    const logged = [];

    this.reloads = reloads;
    this.logged = logged;
    this.published = globalThis.__ireneEmbed;

    this.owner.register(
      'service:browser/window',
      class extends Service {
        location = { reload: () => reloads.push('reload') };
      }
    );

    this.owner.register(
      'service:logger',
      class extends Service {
        error(...args) {
          logged.push(...args);
        }
      }
    );

    /* Stands in for the React bundle, mounting with whatever the test gives it. */
    this.publish = (mountIreneComponent) => {
      globalThis.__ireneEmbed = { mountIreneComponent };
    };

    this.open = () =>
      render(hbs`
        <ReactComponent @name='AnyScreen'>
          <div data-test-placeholder>Loading</div>
        </ReactComponent>
      `);
  });

  hooks.afterEach(function () {
    globalThis.__ireneEmbed = this.published;
  });

  test('a message takes the place of the placeholder when the screen reports it cannot be drawn', async function (assert) {
    let mounted;
    let isDestroyed = false;

    this.publish((_element, options) => {
      mounted = options;

      return {
        update() {},
        destroy() {
          isDestroyed = true;
        },
      };
    });

    await this.open();

    assert.dom(PLACEHOLDER).exists();
    assert.dom(FAILURE).doesNotExist();

    mounted.onFail();

    await settled();

    assert.dom(PLACEHOLDER).doesNotExist();
    assert.dom(FAILURE_TEXT).hasText(t('errorCouldNotLoadData'));
    assert.true(isDestroyed, 'what is left of the screen is taken down');
  });

  test('a message takes the place of a screen that breaks after it was drawn', async function (assert) {
    let mounted;

    this.publish((element, options) => {
      mounted = options;
      element.textContent = 'drawn';
      options.onReady();

      return { update() {}, destroy() {} };
    });

    await this.open();

    assert.dom(PLACEHOLDER).doesNotExist();
    assert.dom().includesText('drawn');

    mounted.onFail();

    await settled();

    assert.dom(FAILURE).exists();
    assert.dom().doesNotIncludeText('drawn');
  });

  test('a message takes the place of the placeholder when the bundle cannot be fetched', async function (assert) {
    const append = document.head.append;

    globalThis.__ireneEmbed = undefined;
    document.head.append = (script) => script.dispatchEvent(new Event('error'));

    try {
      await this.open();
      await settled();
    } finally {
      document.head.append = append;
    }

    assert.dom(PLACEHOLDER).doesNotExist();
    assert.dom(FAILURE_TEXT).hasText(t('errorCouldNotLoadData'));
    assert.strictEqual(this.logged.length, 1, 'the reason is logged');
  });

  test('retry loads the document again', async function (assert) {
    this.publish(() => {
      throw new Error('no such screen');
    });

    await this.open();
    await settled();

    assert.dom(RELOAD_BTN).hasText(t('cyod.viewer.retry'));
    assert.deepEqual(this.reloads, []);

    await click(RELOAD_BTN);

    assert.deepEqual(this.reloads, ['reload']);
  });

  test('a failure reported after the page was left is ignored', async function (assert) {
    let mounted;

    this.publish((_element, options) => {
      mounted = options;

      return { update() {}, destroy() {} };
    });

    this.isOpen = true;

    await render(hbs`
      {{#if this.isOpen}}
        <ReactComponent @name='AnyScreen' />
      {{/if}}
    `);

    this.set('isOpen', false);

    await settled();

    mounted.onFail();

    await settled();

    assert.dom(FAILURE).doesNotExist();
  });
});
