import { Component, OnInit, Input, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-read-more',
  templateUrl: './read-more.component.html',
  styleUrls: ['./read-more.component.css']
})
export class ReadMoreComponent implements OnInit {
  @Input() content: string  ="";
  @Input() limit: number = 200;
  @Input() completeWords: boolean =false;

  isContentToggled: boolean = false;
  nonEditedContent: string = "";

  constructor() {

  }

  ngOnInit() {
    this.nonEditedContent = this.content;
    this.content = this.formatContent(this.content);
  }

  toggleContent() {
    this.isContentToggled = !this.isContentToggled;
    this.content = this.isContentToggled ? this.nonEditedContent : this.formatContent(this.content);
  }

  formatContent(content: string) {
    if (this.showReadMore()) {
      let tempLimit = this.limit;
      if (this.completeWords) {
        tempLimit = content.substring(0, this.limit).lastIndexOf(' ');
      }
      return `${content.substring(0, tempLimit)}...`;
    }
    else {
      return `${content}`;
    }

  }

  showReadMore() {
    return this.nonEditedContent.length > this.limit
  }

}
