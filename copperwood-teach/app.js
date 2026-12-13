// Entry point: loads every screen and starts.
import {boot} from './core.js';import {welcome} from './welcome.js';
import './schedule.js';
import './people.js';
import './office.js';
import './planner.js';
location.hash.length>1?boot():welcome(boot);
