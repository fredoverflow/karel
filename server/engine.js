const PRIMITIVES = new Set([
  'moveForward', 'turnLeft', 'turnAround', 'turnRight', 'pickBeeper', 'dropBeeper'
]);
const PREDICATES = new Set([
  'onBeeper', 'beeperAhead', 'leftIsClear', 'frontIsClear', 'rightIsClear'
]);
const MAX_STEPS = 10000;
const MAX_CALL_DEPTH = 256;

export class ProgramError extends Error {
  constructor(message, line = null, column = null) {
    super(line === null ? message : `${message} (line ${line}, column ${column})`);
    this.name = 'ProgramError';
    this.line = line;
    this.column = column;
  }
}

function tokenize(source) {
  const tokens = [];
  let index = 0;
  let line = 1;
  let column = 1;
  const advance = () => {
    const character = source[index++];
    if (character === '\n') {
      line++;
      column = 1;
    } else column++;
    return character;
  };

  while (index < source.length) {
    const character = source[index];
    if (/\s/.test(character)) {
      advance();
      continue;
    }
    if (source.startsWith('//', index)) {
      while (index < source.length && source[index] !== '\n') advance();
      continue;
    }
    if (source.startsWith('/*', index)) {
      const startLine = line;
      const startColumn = column;
      advance();
      advance();
      while (index < source.length && !source.startsWith('*/', index)) advance();
      if (index >= source.length) throw new ProgramError('Unterminated block comment', startLine, startColumn);
      advance();
      advance();
      continue;
    }

    const startLine = line;
    const startColumn = column;
    if (/[A-Za-z_]/.test(character)) {
      let value = '';
      while (index < source.length && /[A-Za-z0-9_]/.test(source[index])) value += advance();
      tokens.push({ type: 'word', value, line: startLine, column: startColumn });
      continue;
    }
    if (/\d/.test(character)) {
      let value = '';
      while (index < source.length && /\d/.test(source[index])) value += advance();
      tokens.push({ type: 'number', value, line: startLine, column: startColumn });
      continue;
    }
    const pair = source.slice(index, index + 2);
    if (pair === '&&' || pair === '||') {
      advance();
      advance();
      tokens.push({ type: 'symbol', value: pair, line: startLine, column: startColumn });
      continue;
    }
    if ('(){};!'.includes(character)) {
      tokens.push({ type: 'symbol', value: advance(), line: startLine, column: startColumn });
      continue;
    }
    throw new ProgramError(`Unexpected character '${character}'`, startLine, startColumn);
  }
  tokens.push({ type: 'eof', value: '', line, column });
  return tokens;
}

class Parser {
  constructor(source) {
    this.tokens = tokenize(source);
    this.index = 0;
  }

  get current() {
    return this.tokens[this.index];
  }

  fail(message) {
    throw new ProgramError(message, this.current.line, this.current.column);
  }

  accept(value) {
    if (this.current.value !== value) return false;
    this.index++;
    return true;
  }

  expect(value) {
    if (!this.accept(value)) this.fail(`Expected '${value}'`);
  }

  word() {
    if (this.current.type !== 'word') this.fail('Expected an identifier');
    return this.tokens[this.index++].value;
  }

  block() {
    this.expect('{');
    const body = [];
    while (this.current.value !== '}' && this.current.type !== 'eof') body.push(this.statement());
    this.expect('}');
    return body;
  }

  statement() {
    if (this.accept('while')) {
      this.expect('(');
      const condition = this.condition();
      this.expect(')');
      return { type: 'while', condition, body: this.block() };
    }
    if (this.accept('repeat')) {
      this.expect('(');
      if (this.current.type !== 'number') this.fail('Expected a repeat count');
      const count = Number(this.tokens[this.index++].value);
      this.expect(')');
      return { type: 'repeat', count, body: this.block() };
    }
    if (this.accept('if')) {
      this.expect('(');
      const condition = this.condition();
      this.expect(')');
      const thenBody = this.block();
      let elseBody = null;
      if (this.accept('else')) elseBody = this.current.value === 'if' ? [this.statement()] : this.block();
      return { type: 'if', condition, thenBody, elseBody };
    }

    const name = this.word();
    this.expect('(');
    this.expect(')');
    this.expect(';');
    return PRIMITIVES.has(name) ? { type: 'primitive', name } : { type: 'call', name };
  }

  condition() {
    return this.disjunction();
  }

  disjunction() {
    let condition = this.conjunction();
    while (this.accept('||')) condition = { type: 'or', left: condition, right: this.conjunction() };
    return condition;
  }

  conjunction() {
    let condition = this.unaryCondition();
    while (this.accept('&&')) condition = { type: 'and', left: condition, right: this.unaryCondition() };
    return condition;
  }

  unaryCondition() {
    if (this.accept('!')) return { type: 'not', condition: this.unaryCondition() };
    if (this.accept('(')) {
      const condition = this.condition();
      this.expect(')');
      return condition;
    }
    const predicate = this.word();
    this.expect('(');
    this.expect(')');
    if (!PREDICATES.has(predicate)) this.fail(`Unknown condition '${predicate}'`);
    return { type: 'predicate', name: predicate };
  }

  program() {
    const commands = new Map();
    while (this.current.type !== 'eof') {
      if (!this.accept('void')) this.fail("Command definitions must start with 'void'");
      const name = this.word();
      if (PRIMITIVES.has(name) || PREDICATES.has(name)) this.fail(`Cannot redefine built-in command '${name}'`);
      if (commands.has(name)) this.fail(`Duplicate command '${name}'`);
      this.expect('(');
      this.expect(')');
      commands.set(name, this.block());
    }
    if (commands.size === 0) this.fail('No command definition found');
    for (const body of commands.values()) this.validateCalls(body, commands);
    return commands;
  }

  validateCalls(body, commands) {
    for (const action of body) {
      if (action.type === 'call' && !commands.has(action.name)) {
        throw new ProgramError(`Unknown command '${action.name}'`);
      }
      if (action.body) this.validateCalls(action.body, commands);
      if (action.thenBody) this.validateCalls(action.thenBody, commands);
      if (action.elseBody) this.validateCalls(action.elseBody, commands);
    }
  }
}

function cloneWorld(world) {
  return {
    karelX: world.karelX,
    karelY: world.karelY,
    direction: world.direction,
    beepers: [...world.beepers],
    walls: [...world.walls]
  };
}

function cellAhead(world, direction = world.direction) {
  const delta = [[1, 0], [0, -1], [-1, 0], [0, 1]][direction];
  return [world.karelX + delta[0], world.karelY + delta[1]];
}

function wallAhead(world, direction = world.direction) {
  const { karelX: x, karelY: y } = world;
  return [`V:${x + 1}:${y}`, `H:${x}:${y}`, `V:${x}:${y}`, `H:${x}:${y + 1}`][direction];
}

function isClear(world, direction = world.direction) {
  const [x, y] = cellAhead(world, direction);
  return x >= 0 && x < 10 && y >= 0 && y < 10 && !world.walls.includes(wallAhead(world, direction));
}

function evaluate(condition, world) {
  switch (condition.type) {
    case 'predicate':
      if (condition.name === 'onBeeper') return world.beepers.includes(world.karelY * 10 + world.karelX);
      if (condition.name === 'beeperAhead') {
        const [x, y] = cellAhead(world);
        return x >= 0 && x < 10 && y >= 0 && y < 10 && world.beepers.includes(y * 10 + x);
      }
      if (condition.name === 'frontIsClear') return isClear(world);
      if (condition.name === 'leftIsClear') return isClear(world, (world.direction + 1) & 3);
      return isClear(world, (world.direction + 3) & 3);
    case 'not':
      return !evaluate(condition.condition, world);
    case 'and':
      return evaluate(condition.left, world) && evaluate(condition.right, world);
    case 'or':
      return evaluate(condition.left, world) || evaluate(condition.right, world);
    default:
      throw new Error('Invalid condition node');
  }
}

function pushBody(stack, body) {
  for (let index = body.length - 1; index >= 0; index--) stack.push(body[index]);
}

function executePrimitive(name, world) {
  switch (name) {
    case 'moveForward':
      if (!isClear(world)) throw new Error('Cannot move through a wall');
      [world.karelX, world.karelY] = cellAhead(world);
      break;
    case 'turnLeft':
      world.direction = (world.direction + 1) & 3;
      break;
    case 'turnAround':
      world.direction = (world.direction + 2) & 3;
      break;
    case 'turnRight':
      world.direction = (world.direction + 3) & 3;
      break;
    case 'pickBeeper': {
      const index = world.beepers.indexOf(world.karelY * 10 + world.karelX);
      if (index < 0) throw new Error('There is no beeper to pick up');
      world.beepers.splice(index, 1);
      break;
    }
    case 'dropBeeper': {
      const key = world.karelY * 10 + world.karelX;
      if (world.beepers.includes(key)) throw new Error('A beeper is already here');
      world.beepers.push(key);
      break;
    }
    default:
      throw new Error(`Unknown primitive '${name}'`);
  }
}

export function runProgram(source, level, initialWorld = level.world) {
  if (typeof source !== 'string' || source.length > 256_000) {
    throw new ProgramError('Program source must be a string shorter than 256 KB');
  }
  const commands = new Parser(source).program();
  const entry = commands.get(level.name);
  if (!entry) throw new ProgramError(`Command 'void ${level.name}()' not found`);

  const world = cloneWorld(initialWorld);
  const frames = [cloneWorld(world)];
  const stack = [];
  pushBody(stack, entry);
  let steps = 0;
  let callDepth = 0;

  try {
    while (stack.length > 0) {
      const action = stack.pop();
      if (action.type === 'return') {
        callDepth--;
        continue;
      }
      if (++steps > MAX_STEPS) throw new Error('Infinite loop detected (step limit reached)');

      switch (action.type) {
        case 'primitive':
          executePrimitive(action.name, world);
          frames.push(cloneWorld(world));
          break;
        case 'call':
          if (++callDepth > MAX_CALL_DEPTH) throw new Error('Maximum recursion depth exceeded');
          stack.push({ type: 'return' });
          pushBody(stack, commands.get(action.name));
          break;
        case 'repeat':
          if (action.count > 0) {
            stack.push({ type: 'repeatAgain', action, remaining: action.count - 1 });
            pushBody(stack, action.body);
          }
          break;
        case 'repeatAgain':
          if (action.remaining > 0) {
            stack.push({ ...action, remaining: action.remaining - 1 });
            pushBody(stack, action.action.body);
          }
          break;
        case 'while':
          if (evaluate(action.condition, world)) {
            stack.push(action);
            pushBody(stack, action.body);
          }
          break;
        case 'if':
          pushBody(stack, evaluate(action.condition, world) ? action.thenBody : action.elseBody ?? []);
          break;
        default:
          throw new Error('Invalid action node');
      }
    }
  } catch (error) {
    error.frames = frames;
    error.steps = steps;
    throw error;
  }
  return { frames, steps, message: 'Program finished successfully' };
}
