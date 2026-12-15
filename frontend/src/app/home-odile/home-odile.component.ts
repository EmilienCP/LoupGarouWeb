import { Component } from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  imports: [MatMenuModule, MatButtonModule, MatIconModule],
  selector: 'app-home-odile',
  styleUrl: './home-odile.component.css',
  templateUrl: './home-odile.component.html'
})
export class HomeOdileComponent {
  couleurFond: string = "black"
  siteOdile: boolean = true;

  action1(){

  }

  action2(){
    
  }

  action3(){
    
  }
}


