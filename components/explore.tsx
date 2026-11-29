'use client';
import {useLanguage} from './language';
import {PaperExperiments} from './paper-experiments';
export default function Explore(){
 const {language}=useLanguage(),en=language==='en';
 return <div className="explore-page container page-spacing"><header className="page-heading"><h1>{en?'Explore':'探索'}</h1><p>{en?'Small experiments.':'一些小实验。'}</p></header>
 <PaperExperiments/>
 </div>;
}
