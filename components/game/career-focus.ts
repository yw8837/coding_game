/** Align after mounting a task or moving to a new field, never on each keystroke. */
export function focusCareerField(field:HTMLElement){
 field.focus({preventScroll:true});
 alignCareerField(field);
}

/** Opening a file keeps keyboard focus on the disclosure. */
export function alignCareerField(field:HTMLElement){
 const panel=field.closest('.career-main');
 const receipt=panel?.querySelector('.career-playground');
 const form=field.closest('.career-learning-input');
 const bottom=(form??field).getBoundingClientRect().bottom;
 const fits=(start:Element)=>panel&&bottom-start.getBoundingClientRect().top<=panel.clientHeight-20;
 const task=form?.closest('.career-learning-task');
 const source=task?.querySelector('.career-step-source');
 const question=task?.querySelector('h4');
 if(receipt&&fits(receipt)){
  receipt.scrollIntoView({block:'start',behavior:'instant'});
 }else if(source&&(source.hasAttribute('open')||fits(source))){
  source.scrollIntoView({block:'start',behavior:'instant'});
 }else if(question&&fits(question)){
  // The full toolbox or a very short window can leave room only for the question and form.
  question.scrollIntoView({block:'start',behavior:'instant'});
 }else{
  field.scrollIntoView({block:'center',behavior:'instant'});
 }
}
