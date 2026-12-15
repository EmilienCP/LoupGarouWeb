import { ASortieAudio } from "./AsortieAudio";
import type { SoundTouchNode } from '@soundtouchjs/audio-worklet';

export class SortieAudioSoundTouch extends ASortieAudio{
    audio: HTMLAudioElement;
    audioMediaSource: MediaElementAudioSourceNode;
    audioFilter: BiquadFilterNode;
    soundTouch!: SoundTouchNode;
    private pitchValue: number = 0;
    private audioGain: GainNode;

    constructor(audioContext: AudioContext, logs: string[]){
        super(audioContext, logs);
        this.audio = new Audio();
        this.audio.crossOrigin = "anonymous";
        this.audioMediaSource = this.audioContext.createMediaElementSource(this.audio);
        const analyser = this.audioContext.createAnalyser();
        analyser.fftSize = 256;
        this.audioFilter = this.audioContext.createBiquadFilter();
        this.audioFilter.type = 'lowpass';
        this.audioFilter.frequency.value = 20000;
        this.audioGain = this.audioContext.createGain();
        //doit etre importé ici, sinon le cell plante lorsque nous sommes en http pas sécurisé
        import('@soundtouchjs/audio-worklet').then(({SoundTouchNode})=>{
            const processorUrl = new URL(
                '@soundtouchjs/audio-worklet/processor',
                import.meta.url
            ).href;
            SoundTouchNode.register(
                this.audioContext,
                processorUrl
            ).then(()=>{
                this.soundTouch = new SoundTouchNode({
                    context: this.audioContext
                });
                this.audioMediaSource.connect(this.soundTouch);
                this.soundTouch.connect(this.audioFilter);
                this.audioFilter.connect(this.audioGain);
                this.audioGain.connect(analyser);
                analyser.connect(this.audioContext.destination);

                this.audio.preservesPitch = true;
            });
        });
    }

    override play(): void {
        this.logs.push(`play `+this.titre);
        this.logs.push(`Context avant: ${this.audioContext.state}`);

        const resumePromise = this.audioContext.resume();
        const playPromise = this.audio.play();

        Promise.all([resumePromise, playPromise])
            .then(() => {
                this.logs.push(`Context après: ${this.audioContext.state}`);
                this.logs.push("Lecture démarrée");
                this.logs.push(`Paused: ${this.audio.paused}`);
                this.logs.push(`ReadyState: ${this.audio.readyState}`);
                this.logs.push(`Volume: ${this.audio.volume}`);
                this.logs.push(`Muted: ${this.audio.muted}`);
            })
            .catch(err => {
                this.logs.push(`Erreur: ${err.name} - ${err.message}`);
            });
    }

    override pause(): void {
        console.log("`pause`" , this.titre);
        this.audio.pause();
    }
    override stop(): void {
        console.log("stop" , this.titre);
        this.audio.ontimeupdate = ()=>{};
        this.audio.pause();
    }

    override async testLoad(): Promise<void>{
        
    }

    override preparerToune(path: string, timeUpdate: any, finished: any, logOutPut: any, logs:string[], titre: string): void  {
        super.preparerToune(path, timeUpdate, finished, logOutPut, logs, titre);
        this.audio.src = path;
        this.audio.oncanplay = ()=>{
            logOutPut();
            this.audio.oncanplay = ()=>{};
            this.audio.onerror = ()=>{};
            this.audio.ontimeupdate = ()=>{
                timeUpdate();
            }
            finished();
        }
        this.tentativeLoad(this.audio, 4, logs);
    }

    private tentativeLoad(audio: HTMLAudioElement, nbTentatives: number, logs: string[]){
        audio.onerror = ()=>{
          logs.push("tentative load echouee reste "+nbTentatives + " link "+audio.src);
          if(nbTentatives>0){
            nbTentatives--;
            this.tentativeLoad(audio, nbTentatives, logs);
          } else {
            logs.push("tentative de load echouee")
          }
        }
        audio.load();
    }

    
    override paused(): boolean {
        return this.audio.paused;
    }

    override getCurrentTimeImp(): number{
        return this.audio.currentTime;
    }
    
    override setCurrentTimeImp(value: number, fctApresOnStop?: any): void{
        this.audio.currentTime = value;
        if(fctApresOnStop){
            fctApresOnStop();
        }
    }

    override setVolume(value: number): void {
        const volume = -((value - 1) ** 2) + 1;

        this.audioGain.gain.setTargetAtTime(
            volume,
            this.audioContext.currentTime,
            0.015
        );
        if(this.audioGain.gain.value !== volume){
            this.logs.push(`Volume: ${volume} - ${this.titre}`);
        }
    }

    override setFrequencyType(high: boolean): void {
        this.audioFilter.type = high ? 'highpass' : 'lowpass';

        //console.log( "type " + this.audioFilter.type + " " + this.titre);
    }

    override setFrequencyValue(value: number): void {
        // Limiter la valeur du slider entre 0 et 1
        value = Math.max(0, Math.min(1, value));

        const min = 20;
        const milieu = 500;
        const max = 10000;

        let frequency: number;

        if (value <= 0.5) {
            // 20 Hz -> 500 Hz
            const t = value * 2;

            frequency = min * Math.pow(milieu / min, t);
        } else {
            // 500 Hz -> 10 000 Hz
            const t = (value - 0.5) * 2;

            frequency = milieu * Math.pow(max / milieu, t);
        }

        this.audioFilter.frequency.setTargetAtTime(
            frequency,
            this.audioContext.currentTime,
            0.02
        );

        //console.log("frequence " + Math.round(frequency) + " titre " + this.titre);
    }

    override setPlaybackRate(value: number): void {
        this.audio.playbackRate = value;
        //console.log("rate", value);
    }

    override setPitch(value: number): void {
        if(this.pitchValue !== value){
            this.logs.push("pitch "+value+ " titre "+this.titre);
            this.pitchValue = value;
            const pitchRatio = Math.pow(2, value / 12);
            this.soundTouch.pitch.value = pitchRatio;
        }
    }

    override getPitch(): number {
        return this.pitchValue;
    }

    override pitchable(): boolean {
        return true;
    }
    
}
