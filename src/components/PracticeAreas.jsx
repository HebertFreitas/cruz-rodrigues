import { Fragment } from 'react';
import { practiceAreas } from '../practiceAreas';
import PracticeCard from './PracticeCard';
import ReelCard from './ReelCard';

export default function PracticeAreas() {
  let order = 0;
  return (
<section className="practice" id="areas-de-atuacao" aria-labelledby="practice-title">
<div className="section-label" id="practice-title"><i aria-hidden="true"></i>Áreas de atuação<span>01 — O que fazemos</span></div>
<div className="cards" role="list">
{practiceAreas.map((area, index) => (
  <Fragment key={area.id}>
    <PracticeCard area={area} index={index} total={practiceAreas.length} order={++order} />
    {area.reels?.length > 0 && <ReelCard area={area} order={++order} />}
  </Fragment>
))}
</div>
</section>
  );
}
