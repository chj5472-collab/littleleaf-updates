'use strict';
require('./second-sim.cjs').region('wordfall','mage',1);
for(const [name,job,part] of [
 ['unbound','mage',2],['vowelspring','mage',3],['reedveil','archer',1],['saltflight','archer',2],
 ['nightpine','archer',3],['tidebreak','fighter',1],['cinderpit','fighter',2],['openhand','fighter',3]
])require('./second-sim.cjs').region(name,job,part);
