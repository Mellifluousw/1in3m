import React from 'react'
import { Composition, registerRoot } from 'remotion'
import { Reel } from './Reel'
import { FPS, LIFE, duration } from './story'
import { Film, FILM_LEN } from './film/Film'
import { BrickReel, BRICK_LEN } from './brick/BrickReel'
import { Eesh, FPS as EFPS, calcEesh } from './eesh/Eesh'
import { EeshEp2, EP2_LEN, ep2Defaults, calcEp2 } from './eesh/EeshEp2'
import { EeshEp2B, EP2B_LEN, ep2bDefaults, calcEp2B } from './eesh/EeshEp2B'
import { EeshEp3, EP3_LEN, ep3Defaults, calcEp3 } from './eesh/EeshEp3'
import { EeshEp4, EP4_LEN, ep4Defaults, calcEp4 } from './eesh/EeshEp4'

const Root: React.FC = () => (
  <>
    <Composition id="Reel" component={Reel} width={1080} height={1920} fps={FPS} durationInFrames={duration(LIFE)} defaultProps={{ story: LIFE }} />
    <Composition id="Brick" component={BrickReel} width={1080} height={1920} fps={30} durationInFrames={BRICK_LEN} />
    <Composition id="Film" component={Film} width={1080} height={1920} fps={30} durationInFrames={FILM_LEN} />
    <Composition id="Eesh" component={Eesh} width={1080} height={1920} fps={EFPS} durationInFrames={1680} defaultProps={{ durs: [96, 72, 72, 96, 72, 72, 96, 144, 144, 240, 240, 192, 144], hasVoice: [false, false, false, false, false, false, false, false, false, false, false, false, false] }} calculateMetadata={calcEesh} />
    <Composition id="EeshEp2" component={EeshEp2} width={1080} height={1920} fps={EFPS} durationInFrames={EP2_LEN} defaultProps={ep2Defaults} calculateMetadata={calcEp2} />
    <Composition id="EeshEp2B" component={EeshEp2B} width={1080} height={1920} fps={EFPS} durationInFrames={EP2B_LEN} defaultProps={ep2bDefaults} calculateMetadata={calcEp2B} />
    <Composition id="EeshEp3" component={EeshEp3} width={1080} height={1920} fps={EFPS} durationInFrames={EP3_LEN} defaultProps={ep3Defaults} calculateMetadata={calcEp3} />
    <Composition id="EeshEp4" component={EeshEp4} width={1080} height={1920} fps={EFPS} durationInFrames={EP4_LEN} defaultProps={ep4Defaults} calculateMetadata={calcEp4} />
  </>
)

registerRoot(Root)
