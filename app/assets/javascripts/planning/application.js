// Planning plugin, imported by the planning layout (layouts/assets_injection_layout,
// also used by the activity productions of the core). The behaviours bound
// on the document are set up once; the pages are set up on each load, the
// Vue forms and the calendar are imported when the page has them.
import { eachNew, onEachPage } from 'planning/page';
import 'planning/duplication';
import 'planning/interventions';
import 'planning/batch_modal';
import 'planning/activity_production';
import 'planning/scenarios';

const lazy = (module, selector, method = 'setUp') => () => {
    if (!document.querySelector(selector)) return;
    import(module).then((imported) => eachNew(selector, (element) => imported[method](element)));
};

const setUps = [
    lazy('planning/intervention_template_form', '#intervention_template_form'),
    lazy('planning/technical_itinerary_form', '#technical_itinerary_form'),
    lazy('planning/schedulings', '.schedulings-calendar'),
    lazy('planning/charge_plan_chart', '.plan-charge'),
    lazy('planning/batch_modal', '#activity_production_batch'),
    lazy('planning/duplication', '#technical_itinerary_duplication_modal', 'setUpItineraryDuplication'),
    lazy('planning/scenarios', 'form #crop'),
    lazy('planning/activity_production', '.activity-production-cobbles, #interventions .cobble-content', 'setUpShow'),
];

onEachPage(() => setUps.forEach((setUp) => setUp()));
