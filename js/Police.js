// 初始化变量
        let selectedDepartment = null;
        const navLinks = document.querySelectorAll('.nav-links a');
        const navIndicator = document.querySelector('.nav-indicator');
        
        // 设置导航指示器位置
        function setNavIndicator(target) {
            const activeLink = document.querySelector(`.nav-links a[data-target="${target}"]`);
            if (activeLink) {
                // 计算链接在导航栏中的位置
                const navContainer = document.querySelector('.nav-links');
                const linkRect = activeLink.getBoundingClientRect();
                const navRect = navContainer.getBoundingClientRect();
                
                navIndicator.style.width = `${linkRect.width}px`;
                navIndicator.style.left = `${linkRect.left - navRect.left}px`;
            }
        }
        
        // 设置初始导航指示器位置
        setNavIndicator('home');
        
        // 导航链接点击事件
        // 在现有的导航链接点击事件处理中添加
        navLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                // 如果是警情通报链接，不阻止默认行为
                if(this.getAttribute('target') === '_blank') {
                    return; // 允许默认跳转行为
                }
                
                e.preventDefault();
                
                // 移除所有active类
                navLinks.forEach(l => l.classList.remove('active'));
                
                // 添加active类到当前链接
                this.classList.add('active');
                
                // 更新导航指示器位置
                const target = this.getAttribute('data-target');
                setNavIndicator(target);
                
                // 滚动到对应部分
                document.getElementById(target).scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            });
        });
        
        // 窗口大小改变时更新指示器位置
        window.addEventListener('resize', function() {
            const activeLink = document.querySelector('.nav-links a.active');
            if (activeLink) {
                const target = activeLink.getAttribute('data-target');
                setNavIndicator(target);
            }
        });
        
        // 部门选择函数
        function selectDepartment(card, department) {
            // 移除之前选中的样式
            document.querySelectorAll('.department-card').forEach(c => {
                c.classList.remove('selected');
            });
            
            // 添加选中样式到当前卡片
            card.classList.add('selected');
            selectedDepartment = department;
            
            // 更新模态框标题
            document.getElementById('modalTitle').textContent = `加入${department}`;
            document.getElementById('selectedDepartment').value = department;
            
            // 显示模态框
            document.getElementById('applicationModal').style.display = 'flex';
        }
        
        // 关闭模态框
        function closeModal() {
            document.getElementById('applicationModal').style.display = 'none';
            // 重置表单
            document.getElementById('applicationForm').reset();
            // 隐藏成功消息
            document.getElementById('successMessage').style.display = 'none';
            // 显示表单
            document.getElementById('formContainer').style.display = 'block';
        }
        
        // 滚动到申请部分
        function scrollToJoin() {
            document.getElementById('join').scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
        
        // 发送申请到邮箱
        function sendApplication() {
            if (!selectedDepartment) {
                alert("请先选择您要申请的部门");
                return;
            }
            
            // 获取表单数据
            const fullName = document.getElementById('fullName').value;
            const contact = document.getElementById('contact').value;
            const playerId = document.getElementById('playerId').value;
            const experience = document.getElementById('experience').value;
            const motivation = document.getElementById('motivation').value;
            
            // 验证必填字段
            if (!fullName || !contact || !playerId || !motivation) {
                alert("请填写所有必填字段");
                return;
            }
            
            // 设置收件人邮箱
            const recipientEmail = "3407536802@qq.com";
            
            // 创建邮件主题
            const subject = `旧厂街警察部门申请 - ${selectedDepartment} - ${fullName}`;
            
            // 创建邮件正文
            const body = `申请人姓名: ${fullName}
联系方式: ${contact}
玩家ID: ${playerId}
申请部门: ${selectedDepartment}

相关经验:
${experience || "无"}

申请理由:
${motivation}

提交时间: ${new Date().toLocaleString()}`;
            
            // 编码邮件内容
            const encodedSubject = encodeURIComponent(subject);
            const encodedBody = encodeURIComponent(body);
            
            // 创建mailto链接
            const mailtoLink = `mailto:${recipientEmail}?subject=${encodedSubject}&body=${encodedBody}`;
            
            // 打开邮件客户端
            window.location.href = mailtoLink;
            
            // 显示成功消息
            document.getElementById('formContainer').style.display = 'none';
            document.getElementById('successMessage').style.display = 'block';
        }
        
        // 背景图片数组（服务端可更换）
        const backgroundImages = [
            'https://ts1.tc.mm.bing.net/th/id/R-C.e459370db0adca7217e3cf54671df455?rik=jhsQ63pXenvL3Q&riu=http%3a%2f%2fimg1.gamersky.com%2fimage2015%2f01%2f20150113p_7%2fgamersky_01origin_01_201511323335CF.jpg&ehk=yAlTKef48t0DIbmmwU9UxenOU4fyCWe4uhAEyvDbuEI%3d&risl=&pid=ImgRaw&r=0',
            'https://ts1.tc.mm.bing.net/th/id/R-C.e459370db0adca7217e3cf54671df455?rik=jhsQ63pXenvL3Q&riu=http%3a%2f%2fimg1.gamersky.com%2fimage2015%2f01%2f20150113p_7%2fgamersky_01origin_01_201511323335CF.jpg&ehk=yAlTKef48t0DIbmmwU9UxenOU4fyCWe4uhAEyvDbuEI%3d&risl=&pid=ImgRaw&r=0',
            'https://ts1.tc.mm.bing.net/th/id/R-C.e459370db0adca7217e3cf54671df455?rik=jhsQ63pXenvL3Q&riu=http%3a%2f%2fimg1.gamersky.com%2fimage2015%2f01%2f20150113p_7%2fgamersky_01origin_01_201511323335CF.jpg&ehk=yAlTKef48t0DIbmmwU9UxenOU4fyCWe4uhAEyvDbuEI%3d&risl=&pid=ImgRaw&r=0',
            'https://ts1.tc.mm.bing.net/th/id/R-C.e459370db0adca7217e3cf54671df455?rik=jhsQ63pXenvL3Q&riu=http%3a%2f%2fimg1.gamersky.com%2fimage2015%2f01%2f20150113p_7%2fgamersky_01origin_01_201511323335CF.jpg&ehk=yAlTKef48t0DIbmmwU9UxenOU4fyCWe4uhAEyvDbuEI%3d&risl=&pid=ImgRaw&r=0'
        ];
        
        // 服务端设置背景（模拟）
        function setBackgroundImage(index) {
            const overlay = document.querySelector('.background-overlay');
            overlay.style.backgroundImage = `url('${backgroundImages[index]}')`;
        }
        
        // 设置初始背景（服务端控制）
        setBackgroundImage(0);
        
        // 在现有的JavaScript代码中添加以下内容
        
        // 卡片点击跳转事件
        document.querySelectorAll('.department-card').forEach(card => {
            card.addEventListener('click', function(e) {
                // 如果点击的是按钮本身，则不处理，让默认的链接行为生效
                if (e.target.closest('.apply-btn')) {
                    return;
                }
                window.location.href = this.getAttribute('data-href');
            });
        });
        
        // 自动更新年份
        function updateCopyrightYear() {
            const currentYear = new Date().getFullYear();
            const copyrightElement = document.querySelector('.footer-content p:nth-child(2)');
            if (copyrightElement) {
                copyrightElement.textContent = `© ${currentYear} 旧厂街警察部门 版权所有`;
            }
        }
        
        // 页面加载时执行
        window.addEventListener('DOMContentLoaded', () => {
            updateCopyrightYear();
            // ...其他初始化代码...
});