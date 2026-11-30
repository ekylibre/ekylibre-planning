// Activity productions of the core (layout of the plugin): technical
// itinerary fields of the form, chronology of the intervention proposals on
// the show page
import { on } from 'lib/dom';
import { selectorFor } from 'lib/selector';
import { loadChronologies } from 'planning/chronologies';

function bindDocument() {
    // The technical itineraries of the activity and the campaign
    on(document, 'selector:change change', '#activity_production_campaign_id', (event, input) => {
        const association = document.getElementById('technical-itinerary-association');
        const itinerary = document.getElementById('activity_production_technical_itinerary_id');
        if (!association || !itinerary) return;
        const field = input.closest('.selector') || input.parentElement;
        const campaign = field.querySelector("input[name='activity_production[campaign_id]']");
        const url = `/planning/technical_itineraries/unroll?scope%5Bof_activity%5D=${association.dataset.activity}&scope%5Bof_campaign%5D=${campaign ? campaign.value : ''}`;
        const selector = selectorFor(itinerary);
        if (selector) selector.sourceURL(url); else itinerary.dataset.selector = url;
    });

    // Sowing date and batches with a technical itinerary only
    on(document, 'selector:change change', "#activity_production_technical_itinerary_id, [name='activity_production[technical_itinerary_id]']", () => {
        const itinerary = document.getElementById('activity_production_technical_itinerary_id');
        const advanced = document.querySelector('.technical_itinerary_advanced');
        if (!itinerary || !advanced) return;
        const field = itinerary.closest('.selector');
        const value = field ? field.querySelector('.selector-value') : itinerary;
        advanced.classList.toggle('hidden', !(value && value.value));
    });

    // Proposals of a week: shown in the scheduling calendar
    on(document, 'click', '.activity-production-cobbles .week-proposal', (event, element) => {
        fetch(`/planning/schedulings/change_week_preference?date=${encodeURIComponent(element.dataset.interventionProposalWeek)}`, {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
        }).then(() => { window.location.href = '/planning/schedulings'; });
    });

    on(document, 'click', '.activity-production-cobbles .open-modal', (event, element) => {
        window.location.href = `/planning/schedulings?open-modal-proposal-id=${element.dataset.proposalId}`;
    });
}

bindDocument();

// Show page: chronology of the proposals above the interventions
export function setUpShow() {
    const match = window.location.pathname.match(/^\/backend\/activity_productions\/(\d+)$/);
    const anchor = document.querySelector('#interventions .cobble-content');
    if (!match || !anchor) return;
    loadChronologies({ activity_production_id: match[1] }, (html) => anchor.insertAdjacentHTML('beforebegin', html));
}
