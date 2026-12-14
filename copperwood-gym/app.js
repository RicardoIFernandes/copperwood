// Entry point: loads every screen and starts.
import {boot} from './core.js';import {welcome} from './welcome.js';
import './today.js';
import './schedule.js';
import './people.js';
import './crm.js';
import './office.js';
location.hash.startsWith('#/')?boot():welcome(boot);
