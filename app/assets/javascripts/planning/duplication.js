// Duplication of intervention templates (list action) and of technical
// itineraries (toolbar): the modal comes as a Turbo Stream
import { on } from 'lib/dom';
import { showModal } from 'lib/ekylibre_modal';
import { turboStream } from 'lib/http';
import { Turbo } from '@hotwired/turbo-rails';

function openModal(event, link) {
    event.preventDefault();
    event.stopPropagation();
    if (link.classList.contains('disabled') || link.getAttribute('disabled')) return;
    turboStream(link.getAttribute('href')).catch((error) => console.log(error));
}

// Capture: before the links are followed by Turbo or the list actions
document.addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('.btn-duplication_list, #duplicate_technical_itinerary');
    if (link) openModal(event, link);
}, true);

// Selection of the intervention templates of a duplicated itinerary
export function setUpItineraryDuplication(modal) {
    showModal(modal);
    // Cancelled: back to the duplicated itinerary
    on(modal, 'hide.bs.modal', () => {
        if (document.referrer) Turbo.visit(document.referrer); else window.history.back();
    });
}
