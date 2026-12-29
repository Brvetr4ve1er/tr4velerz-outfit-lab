import test from 'node:test';
import assert from 'node:assert/strict';
import {CHARACTERS,GEAR,FAMILIES,SLOTS,defaultLook,validateLook} from '../src/catalog.js';
test('both equipped worlds are valid and independent',()=>{const a=defaultLook(CHARACTERS[0]),b=defaultLook(CHARACTERS[1]);assert.ok(validateLook(a));assert.ok(validateLook(b));a.equipped.outer='coat';assert.equal(b.equipped.outer,'coat');assert.equal(defaultLook(CHARACTERS[0]).equipped.outer,'parka')});
test('mix and remove valid pieces',()=>{let l=defaultLook(CHARACTERS[0]);l.equipped.outer='coat';l.equipped.feet=null;assert.ok(validateLook(l));l.equipped.outer='denim';assert.equal(validateLook(l),false)});
test('reject invalid look and colour data',()=>{let l=defaultLook(CHARACTERS[0]);l.colors.parka=3;assert.equal(validateLook(l),false);assert.equal(validateLook(null),false);l.colors.parka=0;l.character='tiziri';assert.equal(validateLook(l),false)});
test('styling-only boots and six total characters',()=>{assert.equal(CHARACTERS.length,6);assert.equal(CHARACTERS.filter(c=>c.available).length,2);assert.equal(GEAR.boots.sellable,false);assert.equal(SLOTS.flatMap(s=>FAMILIES[s]).length,Object.keys(GEAR).length)});
