import test from 'node:test';
import assert from 'node:assert/strict';
import { levels } from '../server/levels.js';
import { ProgramError, runProgram } from '../server/engine.js';

const firstLevel = levels[0];

test('executes primitive commands and returns independent world frames', () => {
  const result = runProgram(`void karelsFirstProgram() {
    moveForward();
    pickBeeper();
    turnRight();
  }`, firstLevel);

  assert.equal(result.steps, 3);
  assert.equal(result.frames.length, 4);
  assert.deepEqual(result.frames.at(-1), {
    karelX: 1,
    karelY: 9,
    direction: 3,
    beepers: [],
    walls: []
  });
  assert.equal(result.frames[0].karelX, 0);
});

test('evaluates loops, helper commands, and boolean conditions', () => {
  const result = runProgram(`void walkOne() { moveForward(); }
    void karelsFirstProgram() {
      repeat (1) { walkOne(); }
      if (onBeeper() || !frontIsClear()) { turnLeft(); }
    }`, firstLevel);

  assert.equal(result.frames.at(-1).karelX, 1);
  assert.equal(result.frames.at(-1).direction, 1);
});

test('rejects undefined commands and reports the missing entry point', () => {
  assert.throws(
    () => runProgram('void karelsFirstProgram() { missing(); }', firstLevel),
    (error) => error instanceof ProgramError && error.message.includes("Unknown command 'missing'")
  );
  assert.throws(
    () => runProgram('void anotherProgram() {}', firstLevel),
    (error) => error instanceof ProgramError && error.message.includes('karelsFirstProgram')
  );
});

test('reports blocked moves with a partial execution trace', () => {
  const level = { ...firstLevel, world: { ...firstLevel.world, karelX: 9, beepers: [] } };
  assert.throws(
    () => runProgram('void karelsFirstProgram() { moveForward(); }', level),
    (error) => error.message.includes('Cannot move through a wall') &&
      error.frames.length === 1 && error.steps === 1
  );
});

test('stops non-terminating loops at the execution budget', () => {
  assert.throws(
    () => runProgram('void karelsFirstProgram() { while (frontIsClear()) {} }', firstLevel),
    (error) => error.message.includes('step limit')
  );
});
