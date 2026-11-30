// Chronology of the intervention proposals of a land parcel or an activity
// production (planning/schedulings/_intervention_chronologies)
import { getHTML } from 'planning/http';

export function loadChronologies(params, insert) {
    return getHTML('/planning/schedulings/intervention_chronologies', params).then((html) => {
        if (document.querySelector('.activity-production-chronology')) return;
        insert(html);
    });
}
