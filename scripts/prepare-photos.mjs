import { mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const [inputDirectory] = process.argv.slice(2);
if (!inputDirectory) {
  console.error('Usage: npm run photos:prepare -- /path/to/approved-source-photos');
  process.exit(1);
}

const photos = [
  ['project-kitchen-1', 'Kitchen 1/Kitchen 1.jpg'],
  ['project-kitchen-2', 'Kitchen 2/Kitchen 1.jpg'],
  ['project-kitchen-3', 'Kitchen 3/Kitchen 1.jpg'],
  ['project-kitchen-4', 'Kitchen 4/Kitchen 1.jpg'],
  ['project-kitchen-5', 'Kitchen 6/Kitchen 3.jpg'],
  ['project-kitchen-6', 'Kitchen 7/Kitchen 1.jpg'],
  ['project-kitchen-7', 'Kitchen 8/Kitchen 1.jpg'],
  ['project-bathroom-1', 'Bath 1/Bath 1.jpg'],
  ['project-bathroom-2', 'Bath 2/Bath 2.jpg'],
  ['project-bathroom-3', 'Bath 3/Bath 3.jpg'],
  ['project-bathroom-4', 'Bath 4/Bath 3.jpg'],
  ['project-bathroom-5', 'Bath 5/Bath 1.jpg'],
  ['project-bathroom-6', 'Bath 6/Bath 1.jpg'],
  ['project-bathroom-7', 'Bath 7/Bath 2.jpg'],
  ['project-basement-1', 'Basement 2/Basement 1.jpg'],
  ['project-basement-2', 'Basement 2/Basement 2.jpg'],
  ['project-basement-3', 'Basement 2/Basement 3.jpg'],
  ['project-basement-4', 'Basement 3/Basement 1.jpg'],
  ['project-basement-5', 'Basement 4/Basement 2.jpeg'],
];

const outputDirectory = resolve('public/images');
await mkdir(outputDirectory, { recursive: true });
for (const [name, relativeSource] of photos) {
  const source = join(resolve(inputDirectory), relativeSource);
  const probe = spawnSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=s=x:p=0', source,
  ], { encoding: 'utf8' });
  const [sourceWidth, sourceHeight] = probe.stdout.trim().split('x').map(Number);
  if (probe.status !== 0 || !sourceWidth || !sourceHeight) throw new Error(`Could not inspect ${source}. Check the input file and FFprobe installation.`);
  const cropHeight = sourceHeight > sourceWidth ? Math.min(sourceHeight, Math.floor(sourceWidth * 5 / 4 / 2) * 2) : sourceHeight;
  const variants = [[480, 83, '-480'], [960, 86, '-960'], [sourceWidth, 88, '']]
    .filter(([width], index, all) => width <= sourceWidth && all.findIndex(item => item[0] === width) === index);
  for (const [width, quality, suffix] of variants) {
    const filters = sourceHeight > sourceWidth
      ? `crop=${sourceWidth}:${cropHeight}:0:(ih-${cropHeight})/2,scale=${width}:-2`
      : `scale=${width}:-2`;
    const result = spawnSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y', '-i', source,
      '-vf', filters,
      '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(quality),
      join(outputDirectory, `${name}${suffix}.webp`),
    ], { stdio: 'inherit' });
    if (result.status !== 0) throw new Error(`Could not prepare ${source}. Check the input file and FFmpeg installation.`);
  }
}
