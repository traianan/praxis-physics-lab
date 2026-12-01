import { forceSimulation, forceManyBody, forceLink, forceCollide, forceX, forceY } from 'd3-force';

let simulation;
let generation;
function publish(stable) {
  const nodes = simulation.nodes();
  const positions = new Float32Array(nodes.length * 2);
  nodes.forEach(({x, y}, index) => {
    positions[index * 2] = x;
    positions[index * 2 + 1] = y;
  });
  self.postMessage({ generation, stable, positions }, [positions.buffer]);
}

self.onmessage = ({ data }) => {
  if (data.command === 'pause') { simulation?.stop(); return; }
  if (data.command === 'resume') { simulation?.restart(); return; }
  simulation?.stop();
  generation = data.generation;
  const { nodes, edges, settings, clustered, reduceMotion } = data;
  let lastFrame = 0;
  simulation = forceSimulation(nodes).stop()
    .alpha(settings.intensity).alphaMin(.027).alphaDecay(.055).velocityDecay(settings.damping)
    .force('repulsion', forceManyBody().strength(-settings.repulsion))
    .force('links', forceLink(edges).id(node => node.id).distance(settings.distance).strength(settings.attraction))
    .force('collision', forceCollide(node => settings.collision + node.radius))
    .force('x', forceX(node => clustered ? node.anchorX : 720).strength(settings.centering))
    .force('y', forceY(node => clustered ? node.anchorY : 445).strength(settings.centering));
  if (reduceMotion) {
    simulation.tick(120);
    publish(true);
    return;
  }
  simulation.on('tick', () => { if (++lastFrame % 4 === 0) publish(false); });
  simulation.on('end', () => publish(true));
  simulation.restart();
};
