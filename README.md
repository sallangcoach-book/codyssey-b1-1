이번 프로젝트는 순수 HTML, CSS, JavaScript를 활용하여 반응형 개인 포트폴리오 웹사이트를 구현한 것입니다.

HTML은 시맨틱 태그를 사용하여 콘텐츠의 구조와 의미를 구분했고, CSS는 Flexbox와 Grid를 활용하여 레이아웃을 구성했습니다. 
또한 CSS 변수(다크모드 구현위해 사용)와 미디어 쿼리를 이용해 다크 모드와 반응형 디자인을 구현했습니다.
    1. 일관성: 동일한 색상과 간격을 여러 요소에 적용할 수 있습니다.
    2. 유지보수: 색상을 변경할 때 변수 한 곳만 수정하면 됩니다.
    3. 다크 모드: 테마에 따라 변수값만 변경하여 전체 디자인을 전환할 수 있습니다.
    4. 가독성: 색상 코드 대신 의미 있는 변수명을 사용할 수 있습니다.

JavaScript에서는 querySelector와 addEventListener를 활용하여 DOM 요소를 선택하고 사용자 이벤트를 처리했습니다.

특히 GitHub API를 fetch와 async/await로 호출하여 실제 저장소 데이터를 가져오고, map과 filter를 이용하여 프로젝트 카드를 동적으로 생성하고 언어별 필터링을 구현했습니다.

또한 state 객체를 이용해 다크 모드, 메뉴, API 요청, 폼 검증 등의 상태를 관리했습니다.

전체적으로 사용자 이벤트가 발생하면 상태가 변경되고, 변경된 상태에 따라 화면을 업데이트하는 구조로 구현했습니다.

모바일 퍼스트는 가장 작은 화면을 기준으로 먼저 레이아웃을 설계하고, 화면 크기가 커질수록 추가적인 디자인을 적용 (네비게이션에 Flexbox를, 프로젝트 카드 영역에 Grid)

GitHub API 호출을 위해 async/await와 try/catch를 사용함

파일	역할	담당 기능
index.html	구조	- 웹페이지 콘텐츠 및 시맨틱 구조
css/style.css	디자인	- 색상, 크기, 레이아웃, 반응형
js/app.js	동작	- 이벤트, API, 상태 관리
js/config.js	설정	- 이름, GitHub 아이디, 이메일

시멘틱 태그	(HTML 요소가 어떤 의미와 역할을 하는지 명확하게 표현하는 태그) : 콘텐츠의 의미와 역할을 기준으로 태그를 선택
<img width="486" height="266" alt="스크린샷 2026-12-20 오후 6 43 25" src="https://github.com/user-attachments/assets/61cd7467-45d6-4d8c-a23c-e473351803c1" />

  
<img width="782" height="439" alt="이벤트" src="https://github.com/user-attachments/assets/10f6fca3-ab66-481e-9cd0-4ee54d0d5d51" />

<img width="740" height="188" alt="스크린샷 2026-12-20 오후 6 41 03" src="https://github.com/user-attachments/assets/aed51b27-8401-4668-8ca4-b19e1fbe94d8" />


<img width="756" height="197" alt="스크린샷 2026-12-20 오후 6 39 34" src="https://github.com/user-attachments/assets/eeadc39c-a9f9-44f6-92a1-febad702d2d3" />
