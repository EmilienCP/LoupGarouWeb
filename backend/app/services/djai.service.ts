import { injectable } from "inversify";
import { Toune } from "../../../common/toune";

@injectable()
export class DJAIService {
    private tounes: Toune[] = [];

    constructor(){
        var fs = require('fs');
        fs.readFile('tounes.json', 'utf8', (err: any, data: any)=>{
           JSON.parse(data).forEach((value: any)=>{
               this.tounes.push((value as Toune));
           })
        })
    }

    async getNouveauLink(videoId: string, ajouterDansFichier: boolean = true): Promise<any>{
        //throw new Error("tente de load un nouveau shit");
        console.log("get nouveau link de "+videoId);
        if(ajouterDansFichier == false && this.tounes.map((toune)=>{return toune.videoId}).includes(videoId)){
            return {dejaExistant: true};
        }
        let fetchresponse: any;
        let idUser: string;

        for (let i = 0; i < 10; i++) {
            idUser = "fd4c0215ff392d54cdb17da7327c3752";
            let response = await fetch(
                `https://youtube-mp36.p.rapidapi.com/dl?id=${videoId}`,
                {
                    method: "GET",
                    headers: {
                        "X-RapidAPI-Key": process.env.RAPIDAPI_KEY2!,
                        "X-RapidAPI-Host": "youtube-mp36.p.rapidapi.com"
                    }
                }
            );

            
            fetchresponse = await response.json();
            console.log("Clé 1 configurée :", !!process.env.RAPIDAPI_KEY);
            console.log("Clé 2 configurée :", !!process.env.RAPIDAPI_KEY2);
            console.log("Réponse clé 1 :", fetchresponse);
            if(fetchresponse.message && fetchresponse.message.includes("You have exceeded the MONTHLY")){
                console.log("trop de requetes sur la clé 1, on passe à la clé 2");
                idUser = "fd4c0215ff392d54cdb17da7327c3752";
                response = await fetch(
                    `https://youtube-mp36.p.rapidapi.com/dl?id=${videoId}`,
                    {
                        method: "GET",
                        headers: {
                            "X-RapidAPI-Key": process.env.RAPIDAPI_KEY2!,
                            "X-RapidAPI-Host": "youtube-mp36.p.rapidapi.com"
                        }
                    }
                );
                fetchresponse = await response.json();
                console.log("Réponse clé 2 :", fetchresponse);
            }
            if (fetchresponse.status === "ok") {
                if(ajouterDansFichier){
                    let index: number =this.tounes.map((toune)=>toune.videoId).indexOf(videoId);
                    this.tounes[index].link = fetchresponse.link;
                    this.tounes[index].titre = fetchresponse.title;
                    this.tounes[index].duration = fetchresponse.duration;
                    this.ecrireFichier();
                }
                fetchresponse = {...fetchresponse, idUser: idUser};
                break;
            }

            if (fetchresponse.status !== "processing") {
                console.log("Erreur:", fetchresponse);
                console.log(process.env.RAPIDAPI_KEY2!)
                return undefined;
            }

            await new Promise(resolve => setTimeout(resolve, 2000));
        }

        if (fetchresponse.status !== "ok") {
            console.log("Conversion toujours en cours après 20 secondes");
            return undefined;
        }
        return fetchresponse;
    }

    async creerNouvelleToune(toune: Toune){
        this.tounes.push(toune);
        this.ecrireFichier();
    }

    async modifierToune(toune:Toune, indexToune: number){
        console.log("modifier Toune")
        console.log(indexToune)
        toune.transition = undefined;
        this.tounes[indexToune] = toune;
        this.ecrireFichier();
    }

    ecrireFichier(): void{
        var fs = require('fs');
        let valeurAEcrire: string = JSON.stringify(this.tounes);
        valeurAEcrire = valeurAEcrire.replace(/,"/g, ",\n\"")
        valeurAEcrire = valeurAEcrire.replace(/{/g, "{\n")
        valeurAEcrire = valeurAEcrire.replace(/}/g, "\n}")
        fs.writeFile('tounes.json', valeurAEcrire, 'utf8', ()=>{});
    }

    getTounes(): Toune[]{
        return this.tounes;
    }
}