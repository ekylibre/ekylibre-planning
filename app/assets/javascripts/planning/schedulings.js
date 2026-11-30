// Scheduling calendar (planning/schedulings/index): the interventions and the
// intervention proposals of a week (Vue, in-DOM template), moved between the
// days with SortableJS (dragging out of the columns changes the week), and the
// modal of a proposal (target, doers, tools, inputs, outputs, planning).
import Sortable from 'sortablejs';
import { Turbo } from '@hotwired/turbo-rails';
import { on, toParams } from 'lib/dom';
import { showModal, hideModal } from 'lib/ekylibre_modal';
import { selectorFor, setUpSelectors } from 'lib/selector';
import { mount } from 'planning/vue_app';
import { getHTML, getJSON, send } from 'planning/http';
import { loadChronologies } from 'planning/chronologies';

const FILTERS = ['land_parcel_id', 'worker_id', 'equipment_id', 'activity_id', 'procedure_name'];
const MODAL = '#create-intervention-modal';

function selectedValue(id) {
    const element = document.getElementById(id);
    return element ? element.value : '';
}

// Shows the HTML in the scheduling modal
export function openModalWith(html) {
    const modal = document.querySelector(MODAL);
    if (!modal) return;
    const content = modal.querySelector('.modal-content');
    content.innerHTML = html;
    setUpSelectors(content);
    showModal(modal);
}

export function openProposalModal(proposalId) {
    return getHTML('/planning/schedulings/new_intervention', { intervention_proposal_id: proposalId }).then(openModalWith);
}

function refreshLandParcelChronology() {
    document.querySelectorAll('.activity-production').forEach((element) => element.remove());
    const landParcelId = selectedValue('land_parcel_id');
    const anchor = document.querySelector('.schedulings-chronology');
    if (!landParcelId || !anchor) return;
    loadChronologies({ land_parcel_id: landParcelId }, (html) => anchor.insertAdjacentHTML('beforebegin', html));
}

function setUpCalendar(element) {
    const canEdit = element.dataset.canEdit === 'true';
    const columns = new WeakSet();
    let lastDrop = 0;
    let weekChange = null;

    const vm = mount(element, {
        data: {
            day: '',
            formatted_day: '',
            week: '',
            week_days: [],
            all_columns_empty: true,
            show_details: selectedValue('activity_id') !== '' || selectedValue('procedure_name') !== '',
            interventions: {},
            showInterventionProposal: false,
        },
        mounted() {
            this.loadDatas();
        },
        updated() {
            this.setUpColumns();
        },
        methods: {
            showIntervention(type) {
                return !this.showInterventionProposal || type === 'planned';
            },
            today() {
                this.loadDatas({ day: new Date().toISOString().slice(0, 10) });
            },
            nextWeek() {
                return this.loadDatas({ week: 'next' });
            },
            previousWeek() {
                return this.loadDatas({ week: 'previous' });
            },
            filter() {
                this.loadDatas();
            },
            loadDatas(params = {}) {
                const query = { day: this.formatted_day, ...params };
                FILTERS.forEach((name) => { query[name] = selectedValue(name); });
                return getJSON('/planning/schedulings/weekly_daily_charges', query).then((data) => {
                    this.day = data.day;
                    this.formatted_day = data.formatted_day;
                    this.week = data.human_week;
                    this.week_days = data.week_days;
                    if (data.interventions !== undefined) this.interventions = data.interventions;
                    this.all_columns_empty = Object.values(this.interventions).every((items) => items.length === 0);
                });
            },
            setUpColumns() {
                this.$el.querySelectorAll('.datas-column').forEach((column) => {
                    if (columns.has(column)) return;
                    columns.add(column);
                    Sortable.create(column, {
                        group: { name: 'dragGroup', put: true, pull: true },
                        forceFallback: true,
                        fallbackOnBody: true,
                        disabled: !canEdit,
                        onStart: () => this.startMoveItem(),
                        onEnd: (event) => this.moveItem(event),
                    });
                });
            },
            // Dragging out of the columns loads the previous or the next week
            startMoveItem() {
                const container = this.$el.querySelector('.datas-columns');
                let busy = false;
                const listener = (event) => {
                    const point = event.touches ? event.touches[0] : event;
                    const rect = container.getBoundingClientRect();
                    if (busy || !point) return;
                    let direction = null;
                    if (point.clientX < rect.left) direction = 'previous';
                    if (point.clientX > rect.right) direction = 'next';
                    if (!direction) return;
                    busy = true;
                    (direction === 'previous' ? this.previousWeek() : this.nextWeek()).finally(() => {
                        setTimeout(() => { busy = false; }, 800);
                    });
                };
                document.addEventListener('mousemove', listener);
                document.addEventListener('touchmove', listener);
                weekChange = () => {
                    document.removeEventListener('mousemove', listener);
                    document.removeEventListener('touchmove', listener);
                };
            },
            moveItem(event) {
                if (weekChange) weekChange();
                weekChange = null;
                lastDrop = Date.now();
                const { item, from, to, oldIndex } = event;
                const interventionId = item.getAttribute('intervention-id');
                const planned = item.classList.contains('planned-intervention');
                const dayIndex = to.getAttribute('day-index');
                const weekDay = this.week_days.find((day) => String(day.index) === String(dayIndex));
                // The calendar is rendered again from the server
                item.remove();
                if (from.isConnected) from.insertBefore(item, from.children[oldIndex] || null);
                if (!weekDay) {
                    this.loadDatas();
                    return;
                }
                const action = planned ? 'update_intervention_dates' : 'update_estimated_date';
                send('post', `/planning/schedulings/${interventionId}/${action}`, { day: weekDay.formatted_day })
                    .finally(() => {
                        this.loadDatas();
                        refreshLandParcelChronology();
                    });
            },
            initializeModal(intervention) {
                // A drop is followed by a click on Firefox
                if (Date.now() - lastDrop < 300) return;
                if (intervention.type === 'planned') {
                    getHTML('/backend/interventions/modal', { intervention_id: intervention.id }).then(openModalWith);
                } else {
                    getHTML('/planning/schedulings/new_intervention', {
                        intervention_proposal_id: intervention.id,
                        worker_id: selectedValue('worker_id'),
                        equipment_id: selectedValue('equipment_id'),
                    }).then(openModalWith);
                }
            },
        },
    });

    addFixedHeader(vm.$el);
}

// The day headers stay on top when the page scrolls
function addFixedHeader(calendar) {
    const core = document.getElementById('core');
    const columnsElement = calendar.querySelector('.schedulings-calendar-columns');
    if (!core || !columnsElement) return;
    const offset = columnsElement.offsetTop;
    core.addEventListener('scroll', () => {
        const headers = calendar.querySelectorAll('.schedulings-calendar-columns .column-header');
        const firstColumn = calendar.querySelector('.schedulings-calendar-columns .day-column');
        headers.forEach((header) => {
            if (core.scrollTop >= offset) {
                header.classList.add('column-header--fixed');
                header.style.top = `${core.getBoundingClientRect().top}px`;
                if (firstColumn) header.style.width = `${firstColumn.getBoundingClientRect().width}px`;
            } else {
                header.classList.remove('column-header--fixed');
                header.style.top = 'initial';
            }
        });
    });
}

// Parameters of the proposal modal
function proposalParameters() {
    const modal = document.querySelector(MODAL);
    const valueOf = (root, selector) => {
        const element = root && root.querySelector(selector);
        return element ? element.value : undefined;
    };
    const parameterId = (input) => {
        const search = input.closest('.selector') && input.closest('.selector').querySelector('.selector-search');
        return search ? search.dataset.productParameterId : undefined;
    };
    const products = (name) => [...modal.querySelectorAll(`input[name='intervention[${name}][product_id]']`)]
        .map((input) => ({ product_id: input.value, parameter_id: parameterId(input) }));
    const quantities = (name, part, key) => [...modal.querySelectorAll(`input[name='intervention[${name}][${key}]']`)]
        .map((input) => {
            const block = input.closest(part);
            return {
                [key]: input.value,
                quantity: valueOf(block, '#intervention_quantity_quantity'),
                unit: valueOf(block, '#intervention_quantity_unit'),
                parameter_id: parameterId(input),
            };
        });
    const target = modal.querySelector('input[name=target]:checked');
    return {
        proposal_id: modal.querySelector('.modal-body').dataset.proposalId,
        target: target ? target.value : undefined,
        parcel: valueOf(modal, "input[name='intervention[intervention_target][product_id]']"),
        doers: products('intervention_doer'),
        tools: products('intervention_tool'),
        inputs: quantities('intervention_input', '.input-part', 'product_id'),
        outputs: quantities('intervention_output', '.output-part', 'variant_id'),
    };
}

function updateProposal() {
    return send('put', '/planning/schedulings/update_proposal', proposalParameters());
}

function detailedInterventionUrl(proposalId, checkValidity) {
    return `/planning/schedulings/new_detailed_intervention?${toParams({ proposal_id: proposalId, check_validity: checkValidity })}`;
}

// Delegated behaviours of the modal and the chronologies (bound once)
function bindDocument() {
    on(document, 'click', `${MODAL} #save-intervention-proposal`, (event) => {
        event.preventDefault();
        updateProposal().then((data) => {
            if (data && data.response) hideModal(MODAL);
        });
    });

    on(document, 'click', `${MODAL} #new-detailed-intervention`, (event) => {
        event.preventDefault();
        const { proposal_id: proposalId } = proposalParameters();
        updateProposal().then((data) => {
            if (data && data.response) Turbo.visit(detailedInterventionUrl(proposalId, false));
        });
    });

    on(document, 'click', `${MODAL} #plan-intervention`, (event) => {
        event.preventDefault();
        const { proposal_id: proposalId } = proposalParameters();
        updateProposal()
            .then((data) => {
                if (!data || !data.response) return undefined;
                return send('post', '/planning/schedulings/create_intervention', { proposal_id: proposalId }).then((result) => {
                    if (result && result.save) {
                        window.location.reload();
                    } else {
                        Turbo.visit(detailedInterventionUrl(proposalId, true));
                    }
                });
            })
            .catch((error) => console.log(error));
    });

    // Target of the proposal: land parcel or plant, changes the scope of the product selector
    on(document, 'change', `${MODAL} input[name=target]`, (event) => {
        const input = document.getElementById('intervention_intervention_target_product_id');
        if (!input) return;
        const value = event.target.value;
        let unrollPath = input.dataset.selector;
        const supportId = input.dataset.supportId;
        unrollPath = unrollPath.replace(/(unroll\?.*scope.*of_expression[^=]*)=([^&]*)(&?.*)/, `$1=is+${value}$3`);
        if (value === 'land_parcel' && unrollPath.includes('of_activity_production')) {
            unrollPath = `${unrollPath.split('of_activity_production')[0]}with_id=${supportId}`;
        } else if (value === 'plant' && unrollPath.includes('with_id')) {
            unrollPath = `${unrollPath.split('with_id')[0]}of_activity_production=${input.dataset.activityProduction}`;
        }
        input.dataset.selector = unrollPath;
        const selector = selectorFor(input);
        if (!selector) return;
        if (value === 'land_parcel') {
            selector.value(supportId, true);
        } else {
            selector.clear();
        }
    });

    // Estimated working time of the target
    on(document, 'selector:set selector:change', `${MODAL} #intervention_intervention_target_product_id`, (event) => {
        const field = event.target.closest('.selector');
        const valueField = field && field.querySelector('.selector-value');
        const target = document.querySelector(`${MODAL} input[name=target]:checked`);
        getJSON('/planning/schedulings/update_modal_time', {
            value_id: valueField ? valueField.value : '',
            target: target ? target.value : '',
            proposal_id: document.querySelector(`${MODAL} .modal-body`).dataset.proposalId,
        }).then((data) => {
            const time = document.getElementById('estimated-working-time');
            if (time) time.textContent = data.time;
        });
    });

    on(document, 'change', '#land_parcel_id', () => refreshLandParcelChronology());

    // A week with one proposal opens its modal
    on(document, 'click', '.schedulings-calendar .open-modal', (event, element) => {
        openProposalModal(element.dataset.proposalId);
    });

    // A week with many proposals is shown in the calendar
    on(document, 'click', '.schedulings-calendar .week-proposal', (event, element) => {
        getJSON('/planning/schedulings/change_week_preference', { date: element.dataset.interventionProposalWeek })
            .then(() => window.location.reload());
    });

    // Buttons of a planned intervention in the details modal
    document.addEventListener('show.bs.modal', (event) => {
        const modal = event.target;
        if (!modal.matches || !modal.matches(MODAL)) return;
        const body = modal.querySelector('.modal-body');
        const interventionId = body && body.dataset.interventionId;
        if (!interventionId) return;
        getHTML('/backend/interventions/generate_buttons', { interventions: [interventionId] }).then((html) => {
            const footer = modal.querySelector('.modal-footer');
            if (html && footer) footer.insertAdjacentHTML('beforeend', html);
        });
    });
}

bindDocument();

export function setUp(element) {
    setUpCalendar(element);
    const proposalId = new URLSearchParams(window.location.search).get('open-modal-proposal-id');
    if (proposalId) openProposalModal(proposalId);
    refreshLandParcelChronology();
}
