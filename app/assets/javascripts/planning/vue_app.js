// Vue 2 (ES module build pinned by the plugin) with the components of the
// planning forms: list-input (records of an unroll action), recurring-intervention,
// the click-outside directive and $http (vue-resource API subset on fetch).
// mount() keeps the template of the element: it is put back before Turbo
// caches the page, so that a restored page is mounted again.
import Vue from 'vue';
import { getJSON, send } from 'planning/http';

Vue.config.productionTip = false;
Vue.config.devtools = false;

function responseOf(data) {
    return { body: data, data, bodyText: typeof data === 'string' ? data : JSON.stringify(data) };
}

function failure(error) {
    const data = error.response ? error.response.data : null;
    return Promise.reject({ ...responseOf(data), status: error.response ? error.response.status : 0 });
}

Vue.prototype.$http = {
    get(url, options = {}) {
        return getJSON(url, options.params).then(responseOf, failure);
    },
    post(url, data) {
        return send('post', url, data).then(responseOf, failure);
    },
    put(url, data) {
        return send('put', url, data).then(responseOf, failure);
    },
};

// Calls the method of the context named by the directive on clicks outside
// the element
Vue.directive('click-outside', {
    bind(el, binding, vnode) {
        el.planningClickOutside = (event) => {
            if (el !== event.target && !el.contains(event.target)) vnode.context[binding.expression](event);
        };
        document.body.addEventListener('click', el.planningClickOutside);
    },
    unbind(el) {
        document.body.removeEventListener('click', el.planningClickOutside);
    },
});

Vue.component('list-input', {
    props: ['label', 'top_hint', 'url', 'model', 'element', 'value_label', 'options', 'aid', 'require', 'errors', 'disable'],
    template: `
      <div class='field-group'>
        <label class='form-label' v-bind:class='{ required: require, optional: !require }'>
          <abbr title='Obligatoire' v-if='require'>*</abbr>
          {{ label }}
        </label>
        <div class='field-controls'>
          <div class='selector'>
            <p class='form-text'>{{ top_hint }}</p>
            <input class='selector-search' type='text' ref='input' @keyup='listOfElement(true)' v-model='itemName' v-bind:class='{ has_error: errors != null }' :disabled='disable'>
            <a class='selector-dropdown btn btn-default dropdown-toggle sr-only' @click.prevent='listOfElement(false)' :disabled='disable'></a>
            <p class='errors text-danger' v-if='errors != null'>{{ errors }}</p>
            <div class='items-menu choices-selector activites-list' v-if='showList' v-click-outside='switchModal'>
              <ul class='items-list'>
                <li class='item pointer-item' v-for='item in list' @click='updateValue(item)'>{{ item.label || item.name }}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>`,
    data() {
        return { showList: false, list: [], itemName: this.value_label };
    },
    watch: {
        value_label(value) {
            this.itemName = value;
        },
    },
    methods: {
        listOfElement(search) {
            const params = { options: this.options };
            if (search) params.q = this.itemName;
            this.$http.get(this.url, { params }).then((response) => {
                this.list = response.body;
                if (search) {
                    this.showList = true;
                } else {
                    this.switchModal();
                }
            });
            if (search && (this.itemName || '').length === 0) this.$emit('input', null);
        },
        updateValue(item) {
            this.$emit('input', item.id);
            this.$emit('updated', { item, aid: this.aid });
            this.itemName = item.label || item.name;
            this.switchModal();
        },
        switchModal() {
            this.showList = !this.showList;
        },
    },
});

Vue.component('recurring-intervention', {
    props: { close: String, validate: String, repete_model: String, repete: String, interval: String, template: Object },
    template: `
      <span class='recurring_intervention' v-if='!template.is_planting && !template.is_harvesting && template.parent_hash == null'>
        <a href='#' @click.prevent='showModal = true'><i class='picto picto-repeat'></i></a>
        <div id='duration-modal'>
          <transition>
            <div class='modal modal-mask' v-if='showModal'>
              <div class='modal-wrapper modal-dialog'>
                <div class='modal-content'>
                  <div class='modal-header'><h4 class='modal-title'>Répétition</h4></div>
                  <div class='modal-body'>
                    <div class='modal-form'>
                      <div class='fieldset-legend'>
                        <i class='picto picto-book'></i>
                        {{ repete_model + ' ' + template.intervention_template_name }}
                      </div>
                      <div class='field-group'>
                        <label class='form-label'>{{ repete }}</label>
                        <div class='field-controls'>
                          <div class='input-group'>
                            <input type='number' v-model='repeteTimes' min='0'>
                            <span class='input-group-text'>Fois</span>
                          </div>
                        </div>
                      </div>
                      <div class='field-group'>
                        <label class='form-label'>{{ interval }}</label>
                        <div class='field-controls'>
                          <div class='input-group'>
                            <input type='number' v-model='repeteInterval' min='0'>
                            <span class='input-group-text'>Jours</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class='modal-footer'>
                    <slot name='footer'></slot>
                    <button class='close-modal btn btn-default' @click.prevent='showModal = false'>{{ close }}</button>
                    <button class='validate-modal btn primary' @click.prevent='startDuplicate'>{{ validate }}</button>
                  </div>
                </div>
              </div>
            </div>
          </transition>
        </div>
      </span>`,
    data() {
        return { showModal: false, repeteTimes: 0, repeteInterval: 0 };
    },
    methods: {
        startDuplicate() {
            this.$emit('updated', { template: this.template, repeteTimes: this.repeteTimes, repeteInterval: this.repeteInterval });
            this.showModal = false;
        },
    },
});

let mounted = [];

export function mount(element, options) {
    const original = element.cloneNode(true);
    const vm = new Vue({ el: element, ...options });
    vm.$el.setAttribute('data-planning-mounted', '');
    mounted.push({ vm, original });
    return vm;
}

document.addEventListener('turbo:before-cache', () => {
    mounted.forEach(({ vm, original }) => {
        const element = vm.$el;
        vm.$destroy();
        if (element && element.parentNode) element.replaceWith(original);
    });
    mounted = [];
});

export default Vue;
