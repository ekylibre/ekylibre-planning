// HTTP helpers of the planning modules (core lib/http on fetch), with the
// parameters encoded like jQuery $.param (nested objects and arrays)
import { request } from 'lib/http';
import { toParams } from 'lib/dom';

export function withQuery(url, params) {
    const query = toParams(params || {}).toString();
    if (!query) return url;
    return `${url}${url.includes('?') ? '&' : '?'}${query}`;
}

// GET returning the parsed JSON
export function getJSON(url, params) {
    return request({ url: withQuery(url, params) }).then((response) => response.data);
}

// GET returning HTML (partials, modal contents)
export function getHTML(url, params) {
    return request({ url: withQuery(url, params), headers: { Accept: 'text/html, */*;q=0.5' } })
        .then((response) => response.data);
}

// POST/PUT/PATCH/DELETE of a JSON body, returning the parsed JSON
export function send(method, url, data) {
    return request({ method, url, data }).then((response) => response.data);
}
