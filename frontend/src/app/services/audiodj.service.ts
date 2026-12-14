import { Injectable } from '@angular/core';
import { Calcul, Filtre, Toune, Transition } from '../../../../common/toune';
import { CommunicationService } from './communication.service';
import { Transitions } from './transitions/transition';
import { Fondu } from './transitions/fondu';
import { DivisionFrequences } from './transitions/divisionFrequences';
import { LongueDivisionFrequences } from './transitions/longueDivisionFrequences';
import { SwitchLow } from './transitions/switchLow';
import { ASortieAudio } from './sortieAudio/AsortieAudio';
import { LoopSwitchLow } from './transitions/loopSwitchLow';
import { SortieAudioSoundTouch } from './sortieAudio/sortieAudioSoundTouch';

@Injectable({
  providedIn: 'root'
})
export class AudiodjService {

  private audioContext: AudioContext = new AudioContext()
  private audio: ASortieAudio;
  private audio2: ASortieAudio;
  public toutesLesTounes: Toune[]=[]
  private tounesRestantes: Toune[]= [];
  private tounes: Toune[]= [];
  private enpause: boolean[] = [false, false];
  private pret: boolean[]= [false, false];
  public logs: string[] = [];
  public touneCourante?: Toune;
  public prochaineToune?: Toune;

  //filtres
  filtres: Filtre[] = [];

  constructor(private communicationService: CommunicationService) {
    this.audio = new SortieAudioSoundTouch(this.audioContext, this.logs);
    this.audio2 = new SortieAudioSoundTouch(this.audioContext, this.logs);
  }

  onInit(){
    this.communicationService.getTounes().subscribe((tounes: Toune[])=>{
      this.toutesLesTounes = tounes.slice(0, tounes.length);
      console.log(this.tounes);
      this.tounesRestantes = tounes;
      this.tounes = this.tounes.sort(() => Math.random() - 0.5);
      this.ajouter10Tounes();

      let index: number = 0;
      let touneEnPremier: Toune = this.tounes[index];
      //while(touneEnPremier.titre != "Alan Walker - The Spectre"){
      while(touneEnPremier.titre != "MAGIC SYSTEM - Magic In The Air Feat. Chawki [Clip Officiel]"){
        index++;
        touneEnPremier = this.toutesLesTounes[index];
      }
      if(this.tounes.includes(touneEnPremier)){
        this.tounes.splice(this.tounes.indexOf(touneEnPremier), 1)
      }
      this.tounes.unshift(touneEnPremier);
      index = 0;
      touneEnPremier = this.tounes[index];
      while(touneEnPremier.titre != "Geoplex - Florescence"){
      //while(touneEnPremier.titre != "Khaled - C'est la vie (Clip officiel)"){
        index++;
        touneEnPremier = this.toutesLesTounes[index];
      }
      if(this.tounes.includes(touneEnPremier)){
        this.tounes.splice(this.tounes.indexOf(touneEnPremier), 1)
      }
      this.tounes.unshift(touneEnPremier);
      this.tounes[0].transition = Transition.FONDU;
      this.tounes[1].transition = Transition.FONDU;
      this.tounes[2].transition = Transition.FONDU;
      this.tounes[3].transition = Transition.FONDU;
      this.tounes[4].transition = Transition.FONDU;

      this.tounes[0].debut = true;
    })
    
  }

  init(){
    this.preparerToune(0, this.audio);
    this.preparerToune(1, this.audio2);
    this.changerTitres(0)
    this.audio.setVolume(0);
  }

  getPret(): boolean{
    return this.pret[0] && this.pret[1];
  }

  jouerTheme() {
    if(!this.enpause[0] && !this.enpause[1]){
      this.audio.play();
    }
    if(this.enpause[0]){
      this.enpause[0] = false;
      this.audio.play();
    }
    if(this.enpause[1]){
      this.enpause[1] = false;
      this.audio2.play();
    }
  }

  preparerToune(indexToune: number, audio: ASortieAudio): void{
    if(this.tounes[indexToune+1] == undefined){
      this.ajouter10Tounes();
      if(this.tounes[indexToune] == undefined){
        console.log("what")
        return;
      }
    }
    const toune: Toune = this.tounes[indexToune];
    console.log("preparer toune "+toune.titre);
    if(toune){
      if(toune.link){
        fetch(toune.link, {
            method: 'GET',
            headers: {
                'X-RUN': 'fd4c0215ff392d54cdb17da7327c3752'
            }
        }).then((response: Response)=>{
          if(response.ok){
            this.logs.push("tentative de load fonctionne. Commence a load pour vrai. titre="+toune.titre)
            response.blob().then((blob: Blob)=>{
              const audioUrl = URL.createObjectURL(blob);
              // this.preparerTouneAvecPath(indexToune, audio, audioUrl);
            this.allerChercherNouveauLink(toune, indexToune, audio);
            }, (err)=>{
            this.allerChercherNouveauLink(toune, indexToune, audio);
            })
          } else {
            console.log("erreur 404 voulue");
            this.allerChercherNouveauLink(toune, indexToune, audio);
          }
        }, (err)=>{
          this.allerChercherNouveauLink(toune, indexToune, audio);
        })
      } else {
        this.allerChercherNouveauLink(toune, indexToune, audio);
      }
    } else {
      this.logs.push("tente de preparer une toune qui nexiste pas. Index: "+ indexToune)
      this.mettrePret(indexToune);
    }
  }

  private allerChercherNouveauLink(toune: Toune, indexToune: number, audio: ASortieAudio){
    this.logs.push("va chercher un nouveau link dune musique. titre="+toune.titre)

    this.communicationService.convertMp3(toune.videoId, true).subscribe({
        next: (res: string) => {
            const resp = JSON.parse(res);

            console.log("Réponse complète convertMp3 :", resp);
            console.log("Lien reçu :", resp.link);
            console.log("ID utilisateur :", resp.idUser);
            console.log("Domaine :", new URL(resp.link).hostname);

            if (resp.link) {
                toune.link = resp.link;
                console.log("steak", resp);
                fetch(toune.link!, {
                    method: 'GET',
                    headers: {
                        'X-RUN': resp.idUser
                    }
                })
                .then(async response => {
                      console.log('Status:', response.status);
                      console.log('URL finale:', response.url);
                      console.log('Content-Type:', response.headers.get('content-type'));
                      if (!response.ok) {
                        const errorText = await response.text();

                        console.error("Erreur téléchargement MP3 :", {
                            status: response.status,
                            url: response.url,
                            contentType: response.headers.get('content-type'),
                            error: errorText,
                            link: toune.link
                        });

                        throw new Error(`HTTP ${response.status}`);
                    }
                    return response.blob();
                })
                .then(blob => {
                    const audioUrl = URL.createObjectURL(blob);
                    this.preparerTouneAvecPath(indexToune, audio, audioUrl);
                })
                .catch(err => {
                    console.log("erreur de fetch", err);
                    this.mettrePret(indexToune);
                });
            }
        },
        error: err => {
            console.error("ÉCHEC convertMp3 :", err);
            this.mettrePret(indexToune);
        }
    });
  }

  private preparerTouneAvecPath(indexToune: number, audio: ASortieAudio, path: string): void{
    const toune: Toune = this.tounes[indexToune];
    console.log("nouvelleTransition", toune.titre)
    let transitionCourante: Transitions;
    switch(toune.transition){
      case Transition.FONDU:
        transitionCourante = new Fondu(audio, this.audio, this.audio2, this.tounes, indexToune, this.logs);
        break;
      case Transition.DIVISION_FREQUENCES:
        transitionCourante = new DivisionFrequences(audio, this.audio, this.audio2, this.tounes, indexToune, this.logs);
        break;
      case Transition.LONGUE_DIVISION_FREQUENCES:
        transitionCourante = new LongueDivisionFrequences(audio, this.audio, this.audio2, this.tounes, indexToune, this.logs);
        break;
      case Transition.SWITCH_LOW:
        transitionCourante = new SwitchLow(audio, this.audio, this.audio2, this.tounes, indexToune, this.logs);
        break;
      case Transition.LOOP_SWITCH_LOW:
        transitionCourante = new LoopSwitchLow(audio, this.audio, this.audio2, this.tounes, indexToune, this.logs);
        break;
    }
    audio.preparerToune(path, ()=>{
      const reponses: boolean[] = transitionCourante.timeUpdate(!this.enpause[(this.audio == audio)?1:0]);
        if(reponses[0]){
          this.changerTitres(indexToune+1);
        }
        if(reponses[1]){
          this.preparerToune(indexToune+2, audio);
        }
    }, ()=>{
      if(this.tounes[indexToune-1] !== undefined && this.tounes[indexToune-1].transition == Transition.LOOP_SWITCH_LOW){
        audio.setCurrentTime(this.tounes[indexToune].tempsLoopDebut![0], this.tounes[indexToune]);
      } else {
        audio.setCurrentTime(this.tounes[indexToune].temps[0], this.tounes[indexToune]);
      }
      this.mettrePret(indexToune);
    }, ()=>{
      this.logs.push("fini de load. Titre: "+this.tounes[indexToune].titre);
    }, this.logs, this.tounes[indexToune].titre);
  }

  pause(): void{
    if(!this.audio.paused()){
      this.audio.pause();
      this.enpause[0] = true;
    }
    if(!this.audio2.paused()){
      this.audio2.pause();
      this.enpause[1] = true;
    }
  }

  mettrePret(indexToune: number):void{
    if(indexToune ==0 || indexToune == 1){
      this.pret[indexToune] = true;
    }
  }

  rechangerNouveauFiltres(){
    let indexTouneSuivante: number = this.tounes.indexOf(this.prochaineToune!);
    this.tounesRestantes.push(...this.tounes.splice(indexTouneSuivante+1, this.tounes.length-1-(indexTouneSuivante+1)));
    this.ajouter10Tounes();
  }

  ajouter10Tounes(){
    if(this.tounesRestantes.length == 0){
      return;
    }
    const tounesAuHasard: Toune[] = this.tounesRestantes.slice(0, this.tounesRestantes.length);
    tounesAuHasard.sort(() => Math.random() - 0.5).filter((toune, index)=>{return index < 10});
    const tounesEnOrdre: Toune[] = [];
    let tounePossible: Toune|undefined = this.tounes.length > 0? this.tounes[this.tounes.length-1]:undefined;
    let touneCourante: Toune = this.trouverProchaineToune(tounePossible, tounesAuHasard);
    this.tounesRestantes.splice(this.tounesRestantes.indexOf(touneCourante),1)[0];
    let tounePrecedente: Toune|undefined;
    for(let i: number = 0; i<10; i++){
      //Trouver sa transition
      touneCourante.transition =Transition.SWITCH_LOW;
      if(tounePrecedente){
        if(touneCourante.tempsLoopDebut && tounePrecedente.tempsLoopFin){
          tounePrecedente.transition = Transition.LOOP_SWITCH_LOW;
        }
      }


      tounesEnOrdre.push(touneCourante);
      if(this.tounesRestantes.length == 0){
        break;
      }
      const touneChoisie = this.trouverProchaineToune(touneCourante, this.tounesRestantes);
      this.tounesRestantes.splice(this.tounesRestantes.indexOf(touneChoisie),1)[0];
      tounePrecedente = touneCourante;
      touneCourante = touneChoisie;
    }
    this.tounes.push(...tounesEnOrdre);
    console.log(this.tounes.map((toune)=>toune.titre))
    console.log(this.tounes.map((toune)=>toune.transition))
  }

  private trouverProchaineToune(touneCourante: Toune|undefined = undefined, choix: Toune[]): Toune{
    let rapprochementMax: number = 0;
    let touneChoisie: Toune = this.tounes[0];
    choix.forEach((toune: Toune)=>{
      const rapprochement: number = this.calculerRapprochement(touneCourante, toune);
      if(rapprochement > rapprochementMax){
        rapprochementMax = rapprochement;
        touneChoisie = toune;
      }
    })
    return touneChoisie;
  }

  private changerTitres(indexToune: number): void{
    this.touneCourante = this.tounes[indexToune];
    console.log("changer titres "+this.touneCourante.titre);
    if(this.tounes[indexToune+1]){
      this.prochaineToune = this.tounes[indexToune+1];
    } else {
      this.prochaineToune = undefined;
    }
  }

  calculerRapprochement(touneCourante: Toune|undefined = undefined, tounePotentielle: Toune): number{
    let sommeTotale: number = 0;
    this.filtres.forEach((filtre: Filtre)=>{
      let rapprochement: number = 0;
      let rapprochementFiltre: number = 0;
      if(filtre.calcul == Calcul.NORMAL){
        if(touneCourante){
          rapprochement = 1-Math.abs(this.getCaract(touneCourante, filtre.nom)-this.getCaract(tounePotentielle, filtre.nom))
        }
        rapprochementFiltre = 1-Math.abs(filtre.valeur-this.getCaract(tounePotentielle, filtre.nom))
      } else if(filtre.calcul == Calcul.ANNEE){
        if(touneCourante){
          rapprochement = Math.pow(1.01, -((this.getCaract(tounePotentielle, filtre.nom)-this.getCaract(touneCourante, filtre.nom))**2))
        }
        rapprochementFiltre = Math.pow(1.01, -((this.getCaract(tounePotentielle, filtre.nom)-filtre.valeur)**2))
      }
      
      sommeTotale+=rapprochement*(1-filtre.importance)+2*rapprochementFiltre*filtre.importance
    })


    //Tempo
    let tempo: number = Math.random()*100+60;
    if(touneCourante){
      tempo = touneCourante.tempo;
    }
    const valeurDivision: number = Math.max(tounePotentielle.tempo, tempo)/Math.min(tounePotentielle.tempo, tempo);
    const valeurDifference: number = valeurDivision-Math.floor(valeurDivision);
    const rapprochementTempo: number = Math.abs((valeurDifference-0.5)*2);
      sommeTotale+=rapprochementTempo*2;
    return sommeTotale;
  }

  getCaract(toune: Toune, caract: String):number{
    return toune.caracteristiques.filter((carac: (string|number)[])=>{
      return carac[0] == caract;
    })[0][1] as number
  }
}
