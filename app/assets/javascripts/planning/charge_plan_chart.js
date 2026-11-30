// Charge plan (planning/load_plans/index, planning/scenarios/chart): weekly
// workload of the tools and the doers over a year (ECharts bars). A click on
// a week shows its days and its details, a click on a day highlights it and
// shows its details, a second click goes back to the days of the week.
//
// Markup: .plan-charge[data-charges-url][data-details-url][data-scenario-id]
// with .year-selector-label, [data-plan-charge-action] buttons
// (previous-year, next-year, all-activities, activity, unzoom), .bar-chart
// and the details tables (.plan-charge-details .tools/.doers/.inputs).
import * as echarts from 'echarts';
import { getJSON } from 'planning/http';

const COLORS = { tools: '#64B5F6', doers: '#AED581' };
const HIGHLIGHTED_COLORS = { tools: '#01579B', doers: '#33691E' };

function escape(text) {
    const span = document.createElement('span');
    span.textContent = text == null ? '' : String(text);
    return span.innerHTML;
}

class ChargePlanChart {
    constructor(element) {
        this.element = element;
        this.chartElement = element.querySelector('.bar-chart');
        this.chartElement.style.width = '100%';
        this.chartElement.style.height = '400px';
        this.chart = echarts.init(this.chartElement);
        this.year = new Date().getFullYear();
        this.activityId = null;
        this.week = null; // first day (dd/mm) of the week shown, null for the year
        this.labels = [];
        this.selectedIndex = null;
        this.chart.on('click', (params) => this.onBarClick(params.dataIndex));
        this.resize = () => this.chart.resize();
        window.addEventListener('resize', this.resize);
        document.addEventListener('turbo:before-cache', () => this.dispose(), { once: true });
        element.addEventListener('click', (event) => this.onAction(event));
        this.load();
    }

    dispose() {
        window.removeEventListener('resize', this.resize);
        this.chart.dispose();
    }

    onAction(event) {
        const button = event.target.closest('[data-plan-charge-action]');
        if (!button) return;
        event.preventDefault();
        const action = button.dataset.planChargeAction;
        if (action === 'previous-year' || action === 'next-year') {
            this.year += action === 'previous-year' ? -1 : 1;
            this.week = null;
        } else if (action === 'all-activities' || action === 'activity') {
            this.activityId = action === 'activity' ? button.dataset.activityId : null;
            const label = this.element.querySelector('.activity-dropdown-label');
            const dropdown = this.element.querySelector('.activity-dropdown');
            if (label) label.textContent = action === 'activity' ? button.textContent.trim() : dropdown.dataset.originalLabel;
        } else if (action === 'unzoom') {
            this.week = null;
        }
        this.load();
    }

    params(extra = {}) {
        const params = { year: this.year, ...extra };
        if (this.activityId) params.activity_id = this.activityId;
        if (this.element.dataset.scenarioId) params.scenario_id = this.element.dataset.scenarioId;
        return params;
    }

    setLoading(loading) {
        if (loading) this.chart.showLoading(); else this.chart.hideLoading();
    }

    // Loads the weeks of the year or the days of the shown week
    load() {
        const yearLabel = this.element.querySelector('.year-selector-label');
        if (yearLabel) yearLabel.textContent = this.year;
        this.selectedIndex = null;
        this.setLoading(true);
        const params = this.week ? this.params({ week: this.week }) : this.params();
        return getJSON(this.element.dataset.chargesUrl, params).then((data) => {
            this.render(data);
            const unzoom = this.element.querySelector('[data-plan-charge-action="unzoom"]');
            if (unzoom) unzoom.parentElement.classList.toggle('hidden', !this.week);
            if (this.week) {
                this.showDetails(data.tools ? data : null, { week: this.week });
            } else {
                this.hideDetails();
            }
        }).finally(() => this.setLoading(false));
    }

    render(data) {
        this.data = data;
        this.labels = data.labels;
        const series = data.datasets.map((dataset, index) => {
            const type = index === 0 ? 'tools' : 'doers';
            return {
                name: dataset.label,
                type: 'bar',
                barMaxWidth: 50,
                data: dataset.data.map((value, dataIndex) => ({
                    value,
                    itemStyle: { color: dataIndex === this.selectedIndex ? HIGHLIGHTED_COLORS[type] : COLORS[type] },
                })),
                itemStyle: { color: COLORS[type] },
                label: { show: true, position: 'inside', formatter: ({ value }) => (value ? value : '') },
            };
        });
        this.chart.setOption({
            textStyle: { fontFamily: '"Open Sans", "Droid Sans", "Liberation Sans", Helvetica, sans-serif' },
            legend: { top: 0 },
            grid: { left: 60, right: 20, top: 40, bottom: 60 },
            tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
            xAxis: { type: 'category', data: data.labels, axisLabel: { rotate: this.week ? 0 : 45 } },
            yAxis: { type: 'value', min: 0, name: this.element.dataset.yAxisLabel || 'Heures' },
            dataZoom: this.week ? [] : [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 5 }],
            series,
        }, { replaceMerge: ['series', 'dataZoom'] });
    }

    onBarClick(index) {
        const label = this.labels[index];
        if (!this.week) {
            this.week = label;
            this.load();
            return;
        }
        if (this.selectedIndex === index) {
            this.selectedIndex = null;
            this.render(this.data);
            this.load();
            return;
        }
        this.selectedIndex = index;
        this.render(this.data);
        this.loadDetails({ day: label });
    }

    loadDetails(params) {
        this.setLoading(true);
        return getJSON(this.element.dataset.detailsUrl, this.params(params))
            .then((data) => this.showDetails(data))
            .finally(() => this.setLoading(false));
    }

    hideDetails() {
        const details = this.element.querySelector('.plan-charge-details');
        if (details) details.classList.add('hidden');
    }

    showDetails(data, params) {
        if (!data) {
            this.loadDetails(params);
            return;
        }
        const details = this.element.querySelector('.plan-charge-details');
        if (!details) return;
        details.classList.remove('hidden');
        const title = details.querySelector('.cobble-title');
        if (title) title.textContent = data.title;
        ['tools', 'doers', 'inputs'].forEach((type) => {
            const block = details.querySelector(`.details-block.${type}`);
            if (!block) return;
            const rows = data[type] || [];
            block.classList.toggle('hidden', rows.length === 0);
            block.querySelector('tbody').innerHTML = rows.map((row) => `<tr>
                <td>${escape(row.name)}</td>
                <td><a href="${escape(row.link)}">${escape(row.type)}</a></td>
                <td>${escape(row.quantity)}</td>
                <td>${escape(row.available_quantity)}</td>
              </tr>`).join('');
        });
    }
}

export function setUp(element) {
    return new ChargePlanChart(element);
}
