// Entry point: loads every screen and starts.
import {boot} from './core.js';import {welcome} from './welcome.js';
import './work.js';
import './units.js';
import './office.js';
location.hash.length>1?boot():welcome(boot);
