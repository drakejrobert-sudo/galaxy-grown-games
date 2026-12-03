import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeMap, blankMap, demoCampaign, startJourney } from '../src/galaxy/model';
import { startCrewFromPack } from '../src/galaxy/preset';
import { exportCampaign } from '../src/galaxy/storage';

test('private presets preserve artwork and linked maps while party copies have independent journeys', () => {
  const campaign = demoCampaign();
  const map = activeMap(campaign);
  const detail = blankMap('Detail');
  campaign.maps.push(detail);
  map.destinations[0].detailMapId = detail.id;
  map.backgroundImage = 'data:image/png;base64,iVBORw0KGgo=';
  const route = map.routes[0];
  startJourney(campaign, [route.from, route.to]);
  const pack = exportCampaign(campaign);
  assert.throws(() => startCrewFromPack('{}', 'Invalid'));
  const first = startCrewFromPack(pack, 'First crew');
  const second = startCrewFromPack(pack, 'Second crew');
  assert.notEqual(first.id, second.id);
  assert.equal(activeMap(first).backgroundImage, map.backgroundImage);
  assert.equal(activeMap(first).destinations[0].detailMapId, detail.id);
  startJourney(first, [route.from, route.to]);
  activeMap(first).destinations[0].name = 'Edited';
  assert.equal(activeMap(second).journey, null);
  assert.equal(activeMap(second).destinations[0].name, map.destinations[0].name);
  assert.equal(activeMap(startCrewFromPack(pack, 'Third crew')).destinations[0].name, map.destinations[0].name);
});
