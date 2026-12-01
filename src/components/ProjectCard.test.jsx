import {fireEvent, render, screen, within} from '@testing-library/react';
import Projects from './Projects';
import {readmeSections} from './ReadmeContent';

beforeAll(()=>{
 HTMLElement.prototype.scrollBy=jest.fn();
 HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 HTMLDialogElement.prototype.close=function(){this.open=false;};
});

test('R2-D2 and the controller have separate project stories and galleries',()=>{
 render(<Projects/>);
 const droid=screen.getByRole('button',{name:'Read about R2-D2 Droid'}).closest('article');
 const controller=screen.getByRole('button',{name:'Read about Custom RF Controller'}).closest('article');
 expect(droid).not.toBe(controller);
 fireEvent.click(within(droid).getByRole('button',{name:'Read about R2-D2 Droid'}));
 const dialog=within(droid).getByRole('dialog');
 expect(within(dialog).getAllByRole('button',{name:/^Show /})).toHaveLength(4);
 expect(within(dialog).queryByRole('button',{name:/Show Controller/})).not.toBeInTheDocument();
 fireEvent.click(within(dialog).getByRole('tab',{name:'What I Built'}));
 expect(within(dialog).getByRole('tabpanel')).toHaveTextContent('PS3 controller');
 fireEvent.click(within(dialog).getByRole('button',{name:'Previous photo'}));
 expect(within(dialog).getByText('— 4/4')).toBeInTheDocument();
 fireEvent.keyDown(within(dialog).getByRole('tab',{name:'What I Built'}),{key:'ArrowRight'});
 expect(within(dialog).getByRole('tab',{name:'Mechanical Design'})).toHaveAttribute('aria-selected','true');
});

test('curated project results render with tables and text-only information panels',()=>{
 render(<Projects/>);
 const article=screen.getByRole('button',{name:'Read about 32-bit RISC-V Processor'}).closest('article');
 fireEvent.click(within(article).getByRole('button',{name:'Read about 32-bit RISC-V Processor'}));
 const dialog=within(article).getByRole('dialog');
 fireEvent.click(within(dialog).getByRole('tab',{name:'Results & Next Steps'}));
 expect(within(dialog).getByRole('table')).toHaveTextContent('Core dimensions');
 expect(within(dialog).getByRole('tabpanel').querySelectorAll('img')).toHaveLength(0);
 expect(within(dialog).queryByRole('tab',{name:'CPU Architecture'})).not.toBeInTheDocument();
 fireEvent.click(within(dialog).getByRole('tab',{name:'What I Built'}));
 expect(within(dialog).getByRole('tabpanel').querySelectorAll('img')).toHaveLength(0);
});


test('section filtering removes repo guides and empty or placeholder sections and image-only sections',()=>{
 const sections=readmeSections('## Repository Structure\nFolder list\n## Blank\n\n## Planned\nTODO\n## Diagram\n![Architecture](diagram.png)\n## About the Project\nWorking robot.');
 expect(sections.map(section=>section.heading)).toEqual(['About the Project']);
});


test('heading arrows scroll the row and clipped headings automatically come into view',()=>{
 const scrollBy=jest.fn();
 render(<Projects/>);
 const article=screen.getByRole('button',{name:'Read about 32-bit RISC-V Processor'}).closest('article');
 fireEvent.click(within(article).getByRole('button',{name:'Read about 32-bit RISC-V Processor'}));
 const dialog=within(article).getByRole('dialog');
 const row=within(dialog).getByRole('tablist');
 row.scrollBy=scrollBy;
 Object.defineProperty(row,'clientWidth',{value:400});
 row.getBoundingClientRect=()=>({left:0,right:400,width:400});
 fireEvent.click(within(dialog).getByRole('button',{name:'Scroll headings right'}));
 expect(scrollBy).toHaveBeenLastCalledWith({left:280,behavior:'smooth'});
 fireEvent.click(within(dialog).getByRole('button',{name:'Scroll headings left'}));
 expect(scrollBy).toHaveBeenLastCalledWith({left:-280,behavior:'smooth'});
 const results=within(dialog).getByRole('tab',{name:'Results & Next Steps'});
 results.getBoundingClientRect=()=>({left:450,right:530,width:80});
 fireEvent.mouseEnter(results);
 expect(scrollBy).toHaveBeenLastCalledWith({left:142,behavior:'smooth'});
 results.getBoundingClientRect=()=>({left:-60,right:20,width:80});
 fireEvent.mouseEnter(results);
 expect(scrollBy).toHaveBeenLastCalledWith({left:-72,behavior:'smooth'});
 fireEvent.mouseMove(row,{clientX:10});
 expect(scrollBy).toHaveBeenLastCalledWith({left:-140,behavior:'smooth'});
 fireEvent.mouseMove(row,{clientX:200});
 fireEvent.mouseMove(row,{clientX:390});
 expect(scrollBy).toHaveBeenLastCalledWith({left:140,behavior:'smooth'});
});

test('the Mouse Trap slideshow keeps all six images before the demo video',()=>{
 render(<Projects/>);
 fireEvent.click(screen.getByRole('button',{name:'Read about Electronic Mouse Trap'}));
 const gallery=within(screen.getByRole('dialog')).getByRole('region',{name:'Electronic Mouse Trap media gallery'});
 const photos=[
  'Assembled mouse trap with the servo, ESP32, and breadboard wiring',
  'End view of the mouse trap enclosure and servo linkage',
  'Overhead view of the mouse trap with the roof partly open',
  'Mouse trap interior with the roof removed, showing the ultrasonic sensor',
  'CAD render of the electronic mouse trap',
  'KiCad wiring schematic for the ESP32, ultrasonic sensor, servo, and battery supply',
 ];
 const next=within(gallery).getByRole('button',{name:'Next slide'});
 for(const photo of photos){
  expect(within(gallery).getByRole('img',{name:photo})).toBeInTheDocument();
  if(photo==='CAD render of the electronic mouse trap'){
   expect(within(gallery).getByRole('img',{name:photo}).getAttribute('src')).toMatch(/\/mouse-trap-cad\.png$/);
  }
  fireEvent.click(next);
 }

 const video=within(gallery).getByLabelText('Mouse Trap demonstration video');
 expect(video).toHaveAttribute('controls');
 expect(video).toHaveAttribute('playsinline');
 expect(video.getAttribute('src')).toMatch(/\/mouse-trap-demo\.mov$/);
 fireEvent.keyDown(video,{key:'ArrowRight'});
 expect(within(gallery).getByText('— 7/7')).toBeInTheDocument();

 fireEvent.click(next);
 expect(within(gallery).getByText('— 1/7')).toBeInTheDocument();
});

test('Mouse Trap preserves README headings and displays upstream changes',async()=>{
 const originalFetch=global.fetch;
 global.fetch=jest.fn().mockImplementation(async(url)=>{
  expect(url).toBe('https://raw.githubusercontent.com/JoelBiswas/MouseTrap/HEAD/README.md');
  return {ok:true,text:async()=> '### Electronic Mouse Trap\n## About this Project\nOriginal project description.\n## Repository Structure\nFiles listed in the README.'};
 });
 try {
  render(<Projects/>);
  fireEvent.click(screen.getByRole('button',{name:'Read about Electronic Mouse Trap'}));
  const dialog=screen.getByRole('dialog');
  expect(within(dialog).getByRole('tab',{name:'Bill of Materials'})).toBeInTheDocument();
  fireEvent.click(await within(dialog).findByRole('tab',{name:'Repository Structure'}));
  expect(within(dialog).getByRole('tabpanel')).toHaveTextContent('Files listed in the README.');
 } finally {
  global.fetch=originalFetch;
 }
});
