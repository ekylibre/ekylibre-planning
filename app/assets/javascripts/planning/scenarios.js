// Scenario form (planning/scenarios/_form): activities of the campaign, plots
// with their technical itinerary and their batch planting (planning/batch_modal)
import { on } from 'lib/dom';
import { nestedItem } from 'lib/nested_fields';
import { selectorFor } from 'lib/selector';

const CAMPAIGN = '.scenario_campaign';

function campaignId() {
    const value = document.querySelector(`${CAMPAIGN} .selector-value`);
    return value ? value.value : '';
}

function setAddActivityDisabled(disabled) {
    document.querySelectorAll('#scenario_activities-field a').forEach((link) => link.classList.toggle('disabled', disabled));
}

function isShown(element) {
    return !!(element.offsetWidth || element.offsetHeight || element.getClientRects().length);
}

// "Parcelle n" titles of the plots of each activity
function numberPlots() {
    document.querySelectorAll('#crop .planning-activities').forEach((activity) => {
        [...activity.querySelectorAll('.plot')].filter(isShown).forEach((plot, index) => {
            plot.querySelectorAll(':scope > .parcel-name').forEach((title) => title.remove());
            plot.insertAdjacentHTML('afterbegin', `<h3 class='parcel-name'>Parcelle ${index + 1}</h3>`);
        });
    });
}

function activitySearch(activity) {
    return activity && activity.querySelector('.scenario_scenario_activities_activity .selector-search');
}

function bindDocument() {
    on(document, 'cocoon:after-insert', '#crop', (event) => {
        const item = nestedItem(event);
        if (!(item instanceof Element)) return;
        if (item.classList.contains('planning-activities')) {
            const input = item.querySelector('.field-controls input[data-selector]');
            const url = `/backend/activities/unroll?scope[of_campaign]=${campaignId()}`;
            if (input) {
                const selector = selectorFor(input);
                if (selector) selector.sourceURL(url); else input.dataset.selector = url;
            }
            const campaign = document.querySelector(`${CAMPAIGN} .selector-search`);
            if (campaign) campaign.disabled = true;
        }
        if (item.classList.contains('plot')) {
            // Each plot has its own batch modal
            const modal = item.querySelector('#activity_production_batch');
            if (modal) {
                [...modal.classList].filter((name) => name.includes('batch-modal')).forEach((name) => modal.classList.remove(name));
                modal.classList.add(`batch-modal-${Math.random().toString(36).slice(2)}`);
            }
            numberPlots();
        }
    });

    on(document, 'selector:change', CAMPAIGN, () => setAddActivityDisabled(false));

    on(document, 'cocoon:before-remove', '#crop', (event) => {
        const item = nestedItem(event);
        if (!(item instanceof Element)) return;
        const activity = item.closest('.planning-activities') || (item.classList.contains('planning-activities') ? item : null);
        const search = activitySearch(activity);
        if (activity && search) {
            const otherWithItinerary = [...activity.querySelectorAll('.plot')].some((plot) => {
                if (plot === item) return false;
                const value = plot.querySelector('.technical-itinerary .selector-value');
                return value && value.value.length > 0;
            });
            if (!otherWithItinerary || activity.querySelectorAll('.plot').length <= 1) search.disabled = false;
        }
        if (item.classList.contains('planning-activities')) {
            const ownSearch = activitySearch(item);
            // eslint-disable-next-line no-alert
            if (ownSearch && ownSearch.disabled && !window.confirm('Êtes-vous sûr(e) de vouloir supprimer cette activité ?')) {
                event.preventDefault();
                return;
            }
            if (document.querySelectorAll('.planning-activities').length <= 1) {
                document.querySelectorAll(`${CAMPAIGN} .selector input`).forEach((input) => { input.disabled = false; });
            }
        }
    });

    on(document, 'cocoon:after-remove', '#crop', () => numberPlots());

    // A plot with a technical itinerary fixes the activity
    on(document, 'selector:change', '.technical-itinerary', (event, item) => {
        const value = item.querySelector('.selector-value');
        if (!value || value.value.length === 0) return;
        const search = activitySearch(item.closest('.planning-activities'));
        if (search) search.disabled = true;
    });

    // The technical itineraries of the activity
    on(document, 'mousedown focusin', '.technical-itinerary', (event, item) => {
        const activity = item.closest('.planning-activities');
        const value = activity && activity.querySelector('.scenario_scenario_activities_activity .selector-value');
        const input = item.querySelector('.selector-search');
        if (!input || !value) return;
        const url = `/planning/technical_itineraries/unroll?scope[of_activity]=${value.value}`;
        const selector = selectorFor(input);
        if (selector) selector.sourceURL(url); else input.dataset.selector = url;
    });

    // The plots are shown once the activity is chosen
    on(document, 'selector:change', '.scenario_scenario_activities_activity', (event, field) => {
        const fields = field.closest('.fieldset-fields');
        const plots = fields && fields.querySelector('.nested-plots');
        if (plots) {
            plots.hidden = false;
            plots.style.display = '';
        }
    });
}

bindDocument();

export function setUp() {
    numberPlots();
    if (['', undefined].includes(campaignId())) setAddActivityDisabled(true);
}
