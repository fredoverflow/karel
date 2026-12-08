const world = (x = 0, y = 9, direction = 0, beepers = [], walls = []) => ({
  karelX: x,
  karelY: y,
  direction,
  beepers: beepers.map(([bx, by]) => by * 10 + bx),
  walls
});

export const levels = [
  { name: 'karelsFirstProgram', story: 'Move to the beeper, pick it up, and turn right.', world: world(0, 9, 0, [[1, 9]]) },
  { name: 'obtainArtifact', story: 'Karel saves the valuable artifact from the temple.', world: world(3, 5, 0, [[6, 5]], ['V:5:5']) },
  { name: 'defuseOneBomb', story: 'Defuse the bomb on the far side of the room.', world: world(0, 9, 0, [[9, 9]]) },
  { name: 'defuseTwoBombs', story: 'Defuse both bombs and return to the path.', world: world(0, 9, 0, [[0, 0], [9, 9]]) },
  { name: 'practiceHomeRun', story: 'Visit all four corners of the baseball stadium.', world: world(0, 9, 0, [[0, 0], [9, 0], [0, 9], [9, 9]]) },
  { name: 'climbTheStairs', story: 'Climb the stairs and reach the top.', world: world(0, 9, 0, [], ['H:0:9', 'H:1:8', 'H:2:7', 'H:3:6', 'H:4:5', 'H:5:4', 'H:6:3', 'H:7:2', 'H:8:1']) },
  { name: 'fillTheHoles', story: 'Fill the four holes with beepers.', world: world(1, 8, 0, [[1, 8], [3, 8], [5, 8], [7, 8]]) },
  { name: 'saveTheFlower', story: 'Carry the flower to a suitable height.', world: world(0, 9, 0, [[1, 9]]) },
  { name: 'mowTheLawn', story: 'Pick up the scattered beepers.', world: world(1, 7, 0, [[1, 7], [5, 7], [3, 8]]) },
  { name: 'harvestTheField', story: 'Harvest the wheat-shaped beeper pattern.', world: world(5, 7, 1, [[5, 7], [4, 6], [3, 5]]) },
  { name: 'repairTheStreet', story: 'Repair the randomized street.', world: world(0, 8, 0, [], ['H:0:9', 'V:2:9', 'H:4:9', 'V:6:9', 'H:8:9']) },
  { name: 'cleanTheRoom', story: 'Clean a room containing beepers.', world: world(0, 9, 0, [[2, 9], [5, 8], [8, 6], [4, 3]]) },
  { name: 'tileTheFloor', story: 'Lay tiles across the floor.', world: world() },
  { name: 'stealOlympicFire', story: 'Find the Olympic flame at the top of the stairs.', world: world(0, 9, 0, [[7, 3]], ['H:0:9', 'H:1:8', 'H:2:7', 'H:3:6', 'H:4:5']) },
  { name: 'removeTheTiles', story: 'Remove all beepers representing tiles.', world: world(0, 9, 0, Array.from({ length: 100 }, (_, i) => [i % 10, Math.floor(i / 10)])) },
  { name: 'walkTheLabyrinth', story: 'Find the beeper inside the labyrinth.', world: world(0, 9, 0, [[9, 9]], ['V:1:9', 'V:1:8', 'H:1:8', 'V:2:8']) },
  { name: 'hangTheLampions', story: 'Hang lampions below the irregular ceiling.', world: world(0, 9, 0, [[9, 9]], ['H:0:1', 'H:2:2', 'H:4:1', 'H:6:2', 'H:8:1']) },
  { name: 'followTheSeeds', story: 'Follow the trail of seeds.', world: world(5, 4, 2, [[5, 4], [4, 4], [4, 3], [3, 3]]) },
  { name: 'cleanTheTunnels', story: 'Clean beepers from tunnels of varying lengths.', world: world(0, 9, 0, [[2, 9], [5, 9], [8, 9]]) },
  { name: 'increment', story: 'Increment a binary byte.', world: world(9, 0, 2, [[9, 0], [8, 0]]) },
  { name: 'decrement', story: 'Decrement a binary byte.', world: world(9, 0, 2, [[9, 0]]) },
  { name: 'addSlow', story: 'Add two bytes using decrement and increment.', world: world(9, 0, 2, [[9, 0], [8, 1]]) },
  { name: 'saveTheFlowers', story: 'Climb the mountain and save the flowers.', world: world(0, 9, 0, [[1, 8], [2, 7], [3, 6], [4, 5]]) },
  { name: 'findTeddyBear', story: 'Find the teddy bear near the edge of the bed.', world: world(4, 5, 1, [[9, 0]]) },
  { name: 'jumpTheHurdles', story: 'Jump over every hurdle.', world: world(0, 9, 0, [[9, 9]], ['V:2:9', 'V:4:9', 'V:6:9', 'V:8:9']) },
  { name: 'solveTheMaze', story: "Follow Karel's left wall through the maze.", world: world(0, 9, 0, [[9, 9]], ['V:1:9', 'H:1:8', 'V:3:8', 'V:5:8', 'H:5:7', 'V:7:7']) },
  { name: 'quantizeBits', story: 'Convert 10 analog bits to digital values.', world: world(0, 9, 0, [[1, 9], [2, 9], [7, 9]]) },
  { name: 'addFast', story: 'Add two bytes and store the sum.', world: world(9, 0, 3, [[9, 0], [9, 1], [8, 3]]) },
  { name: 'partyAgain', story: 'Cross the weak floor for the next party.', world: world(0, 8, 0, [[9, 8]], ['H:0:1', 'H:2:2', 'H:4:1', 'H:6:2', 'H:8:1']) },
  { name: 'fetchTheStars', story: 'Visit both ends of the frozen lake.', world: world(0, 8, 0, [[0, 1], [0, 2], [0, 3]]) },
  { name: 'secureTheCave', story: 'Break stalactites and build stalagmites.', world: world(0, 9, 0, [[1, 2], [2, 3], [3, 4]]) },
  { name: 'layAndRemoveTiles', story: 'Lay flagstones and remove them in reverse order.', world: world() },
  { name: 'findShelters', story: 'Mark a path while leaving shelters empty.', world: world(4, 4, 1, [], ['H:3:5', 'V:6:4', 'H:7:7', 'V:8:2']) },
  { name: 'addSmart', story: 'Use recursion to add two bytes.', world: world(9, 0, 3, [[9, 0], [9, 1]]) },
  { name: 'computeFibonacci', story: 'Compute the next eight Fibonacci numbers.', world: world(9, 0, 3, [[9, 0], [8, 9], [9, 8]]) }
].map((level, index) => ({ id: index, ...level }));

export function copyWorld(source) {
  return {
    karelX: source.karelX,
    karelY: source.karelY,
    direction: source.direction,
    beepers: [...source.beepers],
    walls: [...source.walls]
  };
}
